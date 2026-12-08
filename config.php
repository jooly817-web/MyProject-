<?php
declare(strict_types=1);

/*
 * إعدادات قاعدة البيانات المحلية في XAMPP.
 * الإعدادات الافتراضية مناسبة لمعظم تثبيتات XAMPP:
 * المستخدم root وكلمة المرور فارغة.
 */
define('DB_HOST', getenv('DB_HOST') ?: '127.0.0.1');
define('DB_NAME', getenv('DB_NAME') ?: 'server_room_monitor');
define('DB_USER', getenv('DB_USER') ?: 'root');
define('DB_PASS', getenv('DB_PASS') !== false ? (string)getenv('DB_PASS') : '');
define('SENSOR_API_KEY', getenv('SENSOR_API_KEY') ?: 'change-this-key-before-connecting-real-hardware');
define('APP_NAME', 'نظام مراقبة غرفة الخوادم');

date_default_timezone_set('Asia/Riyadh');
