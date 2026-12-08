CREATE DATABASE IF NOT EXISTS `server_room_monitor` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `server_room_monitor`;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS settings (
  id INT PRIMARY KEY,
  room_name VARCHAR(180) NOT NULL,
  temp_min DECIMAL(5,2) NOT NULL DEFAULT 18,
  temp_max DECIMAL(5,2) NOT NULL DEFAULT 28,
  humidity_min DECIMAL(5,2) NOT NULL DEFAULT 30,
  humidity_max DECIMAL(5,2) NOT NULL DEFAULT 60,
  smoke_max DECIMAL(5,1) NOT NULL DEFAULT 20,
  refresh_seconds INT NOT NULL DEFAULT 15
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS readings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  temperature DECIMAL(5,2) NOT NULL,
  humidity DECIMAL(5,2) NOT NULL,
  smoke_level DECIMAL(5,1) NOT NULL DEFAULT 0,
  source VARCHAR(100) NOT NULL DEFAULT 'حساسات افتراضية',
  recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_recorded_at (recorded_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS alerts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  severity VARCHAR(20) NOT NULL DEFAULT 'معلومة',
  status VARCHAR(30) NOT NULL DEFAULT 'جديد',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_alert_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS devices (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  kind VARCHAR(80) NOT NULL,
  location VARCHAR(180) NOT NULL,
  source VARCHAR(100) NOT NULL DEFAULT 'محاكاة برمجية',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_seen TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO settings (id, room_name, temp_min, temp_max, humidity_min, humidity_max, smoke_max, refresh_seconds)
VALUES (1, 'غرفة الخوادم - المبنى الرئيسي', 18, 28, 30, 60, 20, 15);

INSERT IGNORE INTO devices (code, name, kind, location, source) VALUES
('SRV-01', 'الخوادم المركزية', 'خادم رئيسي', 'غرفة الخوادم', 'محاكاة برمجية'),
('NET-01', 'أجهزة الشبكة المركزية', 'مبدل الشبكة', 'غرفة الخوادم', 'محاكاة برمجية'),
('TMP-01', 'حساس درجة الحرارة', 'حساس حرارة افتراضي', 'داخل غرفة الخوادم', 'محاكاة برمجية'),
('HUM-01', 'حساس الرطوبة', 'حساس رطوبة افتراضي', 'داخل غرفة الخوادم', 'محاكاة برمجية'),
('SMK-01', 'حساس الدخان', 'حساس دخان افتراضي', 'داخل غرفة الخوادم', 'محاكاة برمجية'),
('AC-01', 'نظام التكييف', 'وحدة تبريد', 'غرفة الخوادم', 'محاكاة برمجية');

INSERT INTO readings (temperature, humidity, smoke_level, source, recorded_at)
SELECT 23.6,45,2.1,'قراءة تجريبية أولية',NOW() - INTERVAL 60 MINUTE
WHERE NOT EXISTS (SELECT 1 FROM readings);
INSERT INTO readings (temperature, humidity, smoke_level, source, recorded_at)
SELECT 23.2,44,2.4,'قراءة تجريبية أولية',NOW() - INTERVAL 55 MINUTE
WHERE (SELECT COUNT(*) FROM readings) = 1;
INSERT INTO readings (temperature, humidity, smoke_level, source, recorded_at)
SELECT 22.9,43,1.8,'قراءة تجريبية أولية',NOW() - INTERVAL 50 MINUTE
WHERE (SELECT COUNT(*) FROM readings) = 2;
INSERT INTO readings (temperature, humidity, smoke_level, source, recorded_at)
SELECT 22.5,42,2.0,'قراءة تجريبية أولية',NOW() - INTERVAL 45 MINUTE
WHERE (SELECT COUNT(*) FROM readings) = 3;
INSERT INTO readings (temperature, humidity, smoke_level, source, recorded_at)
SELECT 22.8,43,2.3,'قراءة تجريبية أولية',NOW() - INTERVAL 40 MINUTE
WHERE (SELECT COUNT(*) FROM readings) = 4;
INSERT INTO readings (temperature, humidity, smoke_level, source, recorded_at)
SELECT 23.1,45,2.2,'قراءة تجريبية أولية',NOW() - INTERVAL 35 MINUTE
WHERE (SELECT COUNT(*) FROM readings) = 5;
INSERT INTO readings (temperature, humidity, smoke_level, source, recorded_at)
SELECT 23.7,46,2.7,'قراءة تجريبية أولية',NOW() - INTERVAL 30 MINUTE
WHERE (SELECT COUNT(*) FROM readings) = 6;
INSERT INTO readings (temperature, humidity, smoke_level, source, recorded_at)
SELECT 24.0,47,2.5,'قراءة تجريبية أولية',NOW() - INTERVAL 25 MINUTE
WHERE (SELECT COUNT(*) FROM readings) = 7;
INSERT INTO readings (temperature, humidity, smoke_level, source, recorded_at)
SELECT 23.8,46,2.4,'قراءة تجريبية أولية',NOW() - INTERVAL 20 MINUTE
WHERE (SELECT COUNT(*) FROM readings) = 8;
INSERT INTO readings (temperature, humidity, smoke_level, source, recorded_at)
SELECT 23.5,45,2.0,'قراءة تجريبية أولية',NOW() - INTERVAL 15 MINUTE
WHERE (SELECT COUNT(*) FROM readings) = 9;
INSERT INTO readings (temperature, humidity, smoke_level, source, recorded_at)
SELECT 23.7,46,2.2,'قراءة تجريبية أولية',NOW() - INTERVAL 10 MINUTE
WHERE (SELECT COUNT(*) FROM readings) = 10;
INSERT INTO readings (temperature, humidity, smoke_level, source, recorded_at)
SELECT 23.6,45,2.1,'قراءة تجريبية أولية',NOW() - INTERVAL 5 MINUTE
WHERE (SELECT COUNT(*) FROM readings) = 11;

INSERT INTO alerts (title, message, severity, status)
SELECT 'تم تشغيل نظام المراقبة', 'بدأ النظام التجريبي بتسجيل قراءات الحرارة والرطوبة بنجاح.', 'معلومة', 'تمت المراجعة'
WHERE NOT EXISTS (SELECT 1 FROM alerts);
