<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$done = false;
$error = '';
try {
    $pdo = new PDO(
        'mysql:host=' . DB_HOST . ';charset=utf8mb4',
        DB_USER,
        DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
    $pdo->exec('CREATE DATABASE IF NOT EXISTS `' . DB_NAME . '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    $pdo->exec('USE `' . DB_NAME . '`');

    $sql = file_get_contents(__DIR__ . '/database.sql');
    $sql = preg_replace('/^\s*CREATE DATABASE.*?;\s*/im', '', $sql);
    $sql = preg_replace('/^\s*USE\s+`?server_room_monitor`?\s*;\s*/im', '', $sql);
    $statements = array_filter(array_map('trim', explode(';', $sql)));
    foreach ($statements as $statement) {
        if ($statement !== '') {
            $pdo->exec($statement);
        }
    }
    $pdo->exec("CREATE TABLE IF NOT EXISTS users (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, username VARCHAR(80) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    // حساب العرض التجريبي: admin / 123456. لا نعيد ضبط كلمة المرور إذا أعيد فتح صفحة التثبيت.
    $seedAdmin = $pdo->prepare('INSERT IGNORE INTO users (username, password_hash) VALUES (?, ?)');
    $seedAdmin->execute(['admin', password_hash('123456', PASSWORD_DEFAULT)]);
    $done = true;
} catch (Throwable $e) {
    $error = $e->getMessage();
}
?>
<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>تثبيت نظام مراقبة غرفة الخوادم</title>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
<style>
body{margin:0;background:#f7f5f6;font-family:Tajawal,Arial,sans-serif;display:grid;place-items:center;min-height:100vh;color:#302b31;padding:20px;box-sizing:border-box}
.card{background:#fff;border:1px solid #eee8ed;border-radius:16px;padding:30px;max-width:520px;width:100%;box-shadow:0 10px 35px #39000e0d}
h1{font-size:23px;margin:0 0 10px;color:#650019}p{line-height:1.9;color:#766e79;font-size:14px}
.success{background:#edf8f1;color:#25865a;padding:13px;border-radius:9px}
.error{background:#fff0ef;color:#b83b45;padding:13px;border-radius:9px;direction:ltr;text-align:left;overflow-wrap:anywhere;font:12px monospace}
a{display:inline-block;background:#c52d65;color:white;text-decoration:none;padding:12px 20px;border-radius:8px;margin-top:15px;font-weight:700}
small{color:#999}
</style>
</head>
<body><main class="card">
<h1>تثبيت نظام مراقبة غرفة الخوادم</h1>
<?php if ($done): ?>
<div class="success"><b>تم تجهيز قاعدة البيانات بنجاح.</b></div>
<p>أصبحت الجداول والبيانات التجريبية جاهزة. يمكنك الآن فتح النظام واستخدامه.</p>
<a href="index.php">فتح النظام</a>
<?php else: ?>
<div class="error"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></div>
<p>تأكد من تشغيل MySQL من لوحة تحكم XAMPP، وأن بيانات قاعدة البيانات في ملف config.php صحيحة، ثم أعد المحاولة.</p>
<a href="install.php">إعادة المحاولة</a>
<?php endif; ?>
<p><small>بعد نجاح التثبيت لا تحتاج إلى تشغيل هذه الصفحة مرة أخرى.</small></p>
</main></body></html>
