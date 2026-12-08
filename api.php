<?php
declare(strict_types=1);
require_once __DIR__ . '/db.php';
if (session_status() !== PHP_SESSION_ACTIVE) session_start();

$pdo = db();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = $_GET['action'] ?? '';
if ($action !== 'sensor_ingest' && empty($_SESSION['user_id'])) {
    json_response(['error' => 'يرجى تسجيل الدخول للمتابعة.'], 401);
}

function get_settings(PDO $pdo): array {
    $row = $pdo->query("SELECT * FROM settings WHERE id=1")->fetch();
    if (!$row) {
        throw new RuntimeException('لم يتم العثور على إعدادات النظام. شغّل install.php أولاً.');
    }
    return $row;
}

function create_alert(PDO $pdo, string $title, string $message): void {
    $stmt = $pdo->prepare("INSERT INTO alerts (title,message,severity,status) VALUES (?,?,?,?)");
    $stmt->execute([$title, $message, 'تحذير', 'جديد']);
}

function save_reading(PDO $pdo, array $data, string $source): array {
    $temperature = filter_var($data['temperature'] ?? null, FILTER_VALIDATE_FLOAT);
    $humidity = filter_var($data['humidity'] ?? null, FILTER_VALIDATE_FLOAT);
    $smoke = filter_var($data['smoke_level'] ?? 0, FILTER_VALIDATE_FLOAT);
    if ($temperature === false || $temperature < -10 || $temperature > 80 ||
        $humidity === false || $humidity < 0 || $humidity > 100 ||
        $smoke === false || $smoke < 0 || $smoke > 100) {
        throw new InvalidArgumentException('تحققي من القيم المدخلة: الحرارة من -10 إلى 80، والرطوبة من 0 إلى 100، ومؤشر الدخان من 0 إلى 100.');
    }

    $stmt = $pdo->prepare("INSERT INTO readings (temperature,humidity,smoke_level,source) VALUES (?,?,?,?)");
    $stmt->execute([$temperature, $humidity, $smoke, mb_substr($source, 0, 100)]);
    $settings = get_settings($pdo);

    $outside = $temperature < (float)$settings['temp_min'] ||
        $temperature > (float)$settings['temp_max'] ||
        $humidity < (float)$settings['humidity_min'] ||
        $humidity > (float)$settings['humidity_max'] ||
        $smoke > (float)$settings['smoke_max'];

    if ($outside) {
        create_alert(
            $pdo,
            'تنبيه من الحساسات',
            "قراءة خارج الحدود المحددة: الحرارة {$temperature}°C، الرطوبة {$humidity}%، مؤشر الدخان {$smoke} وحدة."
        );
    }

    $pdo->exec("UPDATE devices SET last_seen=NOW() WHERE code IN ('TMP-01','HUM-01','SMK-01')");
    $id = (int)$pdo->lastInsertId();
    $read = $pdo->prepare("SELECT * FROM readings WHERE id=?");
    $read->execute([$id]);
    return $read->fetch();
}

try {
    if ($method === 'GET' && $action === 'state') {
        $settings = get_settings($pdo);
        $seconds = max(5, (int)$settings['refresh_seconds']);
        $latest = $pdo->query("SELECT * FROM readings ORDER BY recorded_at DESC,id DESC LIMIT 1")->fetch();

        if (!$latest || (time() - strtotime($latest['recorded_at'])) >= $seconds) {
            $anomaly = random_int(1, 100) <= 7;
            $temperature = $anomaly && random_int(0, 1) === 1
                ? (float)$settings['temp_max'] + random_int(10, 25) / 10
                : random_int(220, 258) / 10;
            $humidity = $anomaly && random_int(0, 1) === 1
                ? min(99, (float)$settings['humidity_max'] + random_int(2, 8))
                : random_int(390, 520) / 10;
            $smoke = $anomaly && random_int(1, 4) === 1
                ? (float)$settings['smoke_max'] + random_int(2, 8)
                : random_int(10, 45) / 10;

            $exists = $pdo->prepare("SELECT id FROM readings WHERE recorded_at >= (NOW() - INTERVAL ? SECOND) LIMIT 1");
            $exists->execute([$seconds]);
            if (!$exists->fetch()) {
                save_reading($pdo, [
                    'temperature' => $temperature,
                    'humidity' => $humidity,
                    'smoke_level' => $smoke
                ], 'حساسات افتراضية');
            }
        }

        $latest = $pdo->query("SELECT * FROM readings ORDER BY recorded_at DESC,id DESC LIMIT 1")->fetch();
        $readings = $pdo->query("SELECT * FROM readings ORDER BY recorded_at DESC,id DESC LIMIT 150")->fetchAll();
        $alerts = $pdo->query("SELECT * FROM alerts ORDER BY created_at DESC,id DESC LIMIT 100")->fetchAll();
        $devices = $pdo->query("SELECT * FROM devices ORDER BY id")->fetchAll();
        $avg = $pdo->query("SELECT COALESCE(AVG(temperature),0) AS avg_temp FROM readings WHERE DATE(recorded_at)=CURDATE()")->fetch();
        $count = $pdo->query("SELECT COUNT(*) AS count FROM alerts WHERE status='جديد'")->fetch();

        json_response([
            'settings' => $settings,
            'latest' => $latest,
            'readings' => $readings,
            'alerts' => $alerts,
            'devices' => $devices,
            'avgTemp' => (float)$avg['avg_temp'],
            'alertCount' => (int)$count['count']
        ]);
    }

    if ($method === 'POST' && $action === 'reading') {
        $body = json_decode(file_get_contents('php://input'), true) ?? [];
        if (isset($body['temperature'])) {
            $source = !empty($body['manual']) ? 'إدخال يدوي' : 'قراءة تجريبية';
            $reading = save_reading($pdo, $body, $source);
        } else {
            $settings = get_settings($pdo);
            $anomaly = random_int(1, 100) <= 10;
            $reading = save_reading($pdo, [
                'temperature' => $anomaly ? (float)$settings['temp_max'] + random_int(10, 30) / 10 : random_int(220, 258) / 10,
                'humidity' => $anomaly ? min(99, (float)$settings['humidity_max'] + random_int(3, 10)) : random_int(390, 520) / 10,
                'smoke_level' => $anomaly ? (float)$settings['smoke_max'] + random_int(2, 8) : random_int(10, 45) / 10
            ], 'حساسات افتراضية');
        }
        json_response(['ok' => true, 'reading' => $reading]);
    }

    if ($method === 'POST' && $action === 'sensor_ingest') {
        $sensorKey = (string)($_SERVER['HTTP_X_SENSOR_KEY'] ?? '');
        if (!hash_equals(SENSOR_API_KEY, $sensorKey)) {
            json_response(['error' => 'مفتاح الحساس غير صحيح.'], 401);
        }
        $body = json_decode(file_get_contents('php://input'), true) ?? [];
        $reading = save_reading($pdo, $body, 'حساس فعلي');
        json_response(['ok' => true, 'reading' => $reading]);
    }

    if ($method === 'PUT' && $action === 'settings') {
        $body = json_decode(file_get_contents('php://input'), true) ?? [];
        $room = trim((string)($body['room_name'] ?? ''));
        $tmin = filter_var($body['temp_min'] ?? null, FILTER_VALIDATE_FLOAT);
        $tmax = filter_var($body['temp_max'] ?? null, FILTER_VALIDATE_FLOAT);
        $hmin = filter_var($body['humidity_min'] ?? null, FILTER_VALIDATE_FLOAT);
        $hmax = filter_var($body['humidity_max'] ?? null, FILTER_VALIDATE_FLOAT);
        $smoke = filter_var($body['smoke_max'] ?? null, FILTER_VALIDATE_FLOAT);
        $refresh = filter_var($body['refresh_seconds'] ?? null, FILTER_VALIDATE_INT);

        if ($room === '' || $tmin === false || $tmax === false || $hmin === false ||
            $hmax === false || $smoke === false || $refresh === false ||
            $tmin >= $tmax || $tmin < -10 || $tmax > 80 ||
            $hmin >= $hmax || $hmin < 0 || $hmax > 100 ||
            $smoke < 0 || $smoke > 100 || $refresh < 5 || $refresh > 300) {
            json_response(['error' => 'تحققي من اسم الغرفة والحدود الدنيا والعليا والقيم المسموحة.'], 422);
        }

        $stmt = $pdo->prepare("UPDATE settings SET room_name=?,temp_min=?,temp_max=?,humidity_min=?,humidity_max=?,smoke_max=?,refresh_seconds=? WHERE id=1");
        $stmt->execute([mb_substr($room, 0, 180), $tmin, $tmax, $hmin, $hmax, $smoke, $refresh]);
        json_response(['ok' => true]);
    }

    if ($method === 'POST' && $action === 'read_alerts') {
        $pdo->exec("UPDATE alerts SET status='تمت المراجعة' WHERE status='جديد'");
        json_response(['ok' => true]);
    }

    json_response(['error' => 'المسار غير موجود'], 404);
} catch (InvalidArgumentException $e) {
    json_response(['error' => $e->getMessage()], 422);
} catch (Throwable $e) {
    json_response(['error' => 'تعذر تنفيذ الطلب: ' . $e->getMessage()], 500);
}
