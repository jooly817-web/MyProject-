#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"
service mariadb start
mariadb --protocol=socket -uroot <<'SQL'
CREATE DATABASE IF NOT EXISTS server_room_monitor CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'monitor_dev'@'127.0.0.1' IDENTIFIED BY 'monitor-local-demo';
CREATE USER IF NOT EXISTS 'monitor_dev'@'localhost' IDENTIFIED BY 'monitor-local-demo';
GRANT ALL PRIVILEGES ON server_room_monitor.* TO 'monitor_dev'@'127.0.0.1';
GRANT ALL PRIVILEGES ON server_room_monitor.* TO 'monitor_dev'@'localhost';
SQL
cat > /etc/apache2/sites-available/000-default.conf <<EOF
<VirtualHost *:80>
    DocumentRoot "${PROJECT_DIR}"
    <Directory "${PROJECT_DIR}">
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>
    SetEnv DB_HOST 127.0.0.1
    SetEnv DB_NAME server_room_monitor
    SetEnv DB_USER monitor_dev
    SetEnv DB_PASS monitor-local-demo
</VirtualHost>
EOF
apache2ctl configtest
service apache2 restart
curl --retry 5 --retry-connrefused --retry-delay 2 -fsS http://127.0.0.1/install.php -o /tmp/server-room-install.html
if ! grep -q 'تم تجهيز قاعدة البيانات بنجاح' /tmp/server-room-install.html; then
    cat /tmp/server-room-install.html
    exit 1
fi
echo 'تم تجهيز الموقع وقاعدة البيانات. افتح المنفذ 80 من Ports.'
