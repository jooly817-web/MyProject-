<?php
require_once __DIR__ . '/config.php';
if (session_status() !== PHP_SESSION_ACTIVE) session_start();
if (empty($_SESSION['user_id'])) {
    header('Location: login.php');
    exit;
}
?>
<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#650019">
<title><?= htmlspecialchars(APP_NAME, ENT_QUOTES, 'UTF-8') ?></title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
</head>
<body>
<div class="layout">
<aside class="sidebar" id="sidebar">
 <div class="brand"><div class="brand-icon">▦</div><div><b>مراقبة غرفة الخوادم</b><small>نظام متابعة البيئة التقنية</small></div></div>
 <div class="nav-caption">القائمة الرئيسية</div>
 <nav class="nav">
  <button class="active" data-page="dashboard"><span>⌂</span>لوحة التحكم</button>
  <button data-page="readings"><span>♨</span>القراءات المباشرة</button>
  <button data-page="charts"><span>▥</span>الرسوم البيانية</button>
  <button data-page="history"><span>▤</span>سجل القراءات</button>
  <button data-page="alerts"><span>♧</span>التنبيهات</button>
  <button data-page="devices"><span>▣</span>الأجهزة والحساسات</button>
  <button data-page="settings"><span>⚙</span>إعدادات النظام</button>
 </nav>
 <div class="sidebar-bottom"><div class="online-box"><span class="online-dot"></span>النظام يعمل<small>قراءات حساسات تجريبية</small></div></div>
</aside>
<div class="overlay" id="overlay"></div>
<main class="main">
 <header class="topbar">
  <div class="top-left"><button class="menu-btn" id="menuBtn" aria-label="فتح القائمة">☰</button><div class="crumb" id="crumb">الرئيسية / لوحة التحكم</div></div>
  <div class="top-right"><span class="clock" id="clock"></span><div class="avatar">م</div><span class="user-label">مدير النظام</span><a class="logout-btn" href="logout.php">تسجيل الخروج</a></div>
 </header>
 <div class="content" id="content"><div class="empty">جارٍ تحميل بيانات النظام...</div></div>
 <footer class="footer"><span>نظام متكامل لمراقبة درجات الحرارة والرطوبة في غرفة تشغيل الخوادم</span><span>مشروع تطبيقي تعليمي</span></footer>
</main>
</div>
<div class="toast" id="toast"></div>
<script src="assets/app.js"></script>
</body>
</html>
