<?php
declare(strict_types=1);
require_once __DIR__ . '/db.php';
$loginBackgroundBase64 = '';
$backgroundParts = glob(__DIR__ . '/assets/background-*.b64') ?: [];
sort($backgroundParts, SORT_STRING);
foreach ($backgroundParts as $backgroundPart) {
    $loginBackgroundBase64 .= trim((string)@file_get_contents($backgroundPart));
}
if (session_status() !== PHP_SESSION_ACTIVE) session_start();

if (!empty($_SESSION['user_id'])) {
    header('Location: index.php');
    exit;
}

$error = '';
if (empty($_SESSION['login_csrf'])) {
    $_SESSION['login_csrf'] = bin2hex(random_bytes(32));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $token = (string)($_POST['csrf_token'] ?? '');
    if (!hash_equals((string)$_SESSION['login_csrf'], $token)) {
        $error = 'انتهت صلاحية الصفحة. حدّث الصفحة وحاول مرة أخرى.';
    } else {
        $username = trim((string)($_POST['username'] ?? ''));
        $password = (string)($_POST['password'] ?? '');
        try {
            $stmt = db()->prepare('SELECT id, username, password_hash FROM users WHERE username = ? LIMIT 1');
            $stmt->execute([$username]);
            $user = $stmt->fetch();
            if ($user && password_verify($password, $user['password_hash'])) {
                session_regenerate_id(true);
                $_SESSION['user_id'] = (int)$user['id'];
                $_SESSION['username'] = $user['username'];
                unset($_SESSION['login_csrf']);
                header('Location: index.php');
                exit;
            }
            $error = 'اسم المستخدم أو كلمة المرور غير صحيحة.';
        } catch (Throwable $e) {
            $error = 'تعذر الاتصال بقاعدة البيانات. شغّل Apache و MySQL ثم افتح install.php أولاً.';
        }
    }
}
?>
<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#650019">
<title>تسجيل الدخول | نظام مراقبة غرفة الخوادم</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
<?php if ($loginBackgroundBase64 !== ''): ?>
<style>.login-scene{background-image:linear-gradient(180deg,rgba(18,0,7,.10),rgba(18,0,7,.20)),url("data:image/webp;base64,<?= $loginBackgroundBase64 ?>")}</style>
<?php endif; ?>
</head>
<body class="login-page">
<div class="login-scene" aria-hidden="true"></div>
<main class="login-card">
  <div class="login-mark" aria-hidden="true">
    <svg viewBox="0 0 64 64" role="img" aria-label="">
      <rect x="8" y="8" width="34" height="14" rx="3"/><rect x="8" y="25" width="34" height="14" rx="3"/><rect x="8" y="42" width="34" height="14" rx="3"/>
      <path d="M15 15h2m5 0h2m-9 17h2m5 0h2m-9 17h2m5 0h2"/>
      <path d="M49 18v19a8 8 0 1 1-8 0V18a4 4 0 0 1 8 0Z"/><path d="M45 29v13"/>
      <circle cx="45" cy="45" r="3"/>
    </svg>
  </div>
  <h1>نظام مراقبة غرفة الخوادم</h1>
  <p class="login-subtitle">متابعة درجات الحرارة والرطوبة وحالة أجهزة الشبكة المركزية</p>
  <?php if ($error): ?><div class="login-error show" role="alert"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></div><?php endif; ?>
  <form method="post" class="login-form" autocomplete="on">
    <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($_SESSION['login_csrf'], ENT_QUOTES, 'UTF-8') ?>">
    <label for="username">اسم المستخدم</label>
    <div class="login-input-wrap">
      <input id="username" name="username" type="text" placeholder="أدخل اسم المستخدم" value="<?= htmlspecialchars((string)($_POST['username'] ?? 'admin'), ENT_QUOTES, 'UTF-8') ?>" autocomplete="username" required>
      <span class="login-input-icon" aria-hidden="true">♙</span>
    </div>
    <label for="password">كلمة المرور</label>
    <div class="login-input-wrap">
      <input id="password" name="password" type="password" placeholder="أدخل كلمة المرور" autocomplete="current-password" required>
      <span class="login-input-icon" aria-hidden="true">♙</span>
      <button class="show-password" type="button" id="showPassword" aria-label="إظهار كلمة المرور">◉</button>
    </div>
    <button class="login-submit" type="submit">تسجيل الدخول <span>←</span></button>
  </form>
  <div class="login-links"><button type="button" id="forgotPassword">هل نسيت كلمة المرور؟</button><span>ليس لديك حساب؟ تواصل مع المسؤول</span></div>
  <div class="login-credentials">بيانات الدخول التجريبية: <b>admin / 123456</b></div>
</main>
<script>
document.getElementById('showPassword').addEventListener('click', function () {
  const field = document.getElementById('password');
  field.type = field.type === 'password' ? 'text' : 'password';
  this.textContent = field.type === 'password' ? '◉' : '◎';
});
document.getElementById('forgotPassword').addEventListener('click', function () {
  alert('لإعادة تعيين كلمة المرور، يرجى التواصل مع مسؤول النظام.');
});
</script>
</body>
</html>
