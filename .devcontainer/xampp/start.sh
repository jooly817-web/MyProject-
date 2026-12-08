#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
XAMPP=/opt/lampp
test -x "$XAMPP/lampp"
# Use only the real XAMPP Apache and MariaDB services, not system packages.
# Bind the database to localhost. Never forward port 3306 publicly.
if ! grep -q '^bind-address=127.0.0.1$' "$XAMPP/etc/my.cnf"; then
  sed -i '/^\[mysqld\]$/a bind-address=127.0.0.1' "$XAMPP/etc/my.cnf"
fi
ln -sfn "$ROOT" "$XAMPP/htdocs/server-room-monitor"
cat > "$XAMPP/etc/extra/server-room-monitor.conf" <<EOF
<Directory "$ROOT">
    Options -Indexes +FollowSymLinks
    AllowOverride All
    Require all granted
</Directory>
<DirectoryMatch "^$ROOT/\\.">
    Require all denied
</DirectoryMatch>
<FilesMatch "^\\.">
    Require all denied
</FilesMatch>
EOF
grep -qF 'Include etc/extra/server-room-monitor.conf' "$XAMPP/etc/httpd.conf" || echo 'Include etc/extra/server-room-monitor.conf' >> "$XAMPP/etc/httpd.conf"
"$XAMPP/lampp" startmysql
for i in $(seq 1 30); do
  if "$XAMPP/bin/mysqladmin" --protocol=tcp -h127.0.0.1 -uroot ping --silent; then break; fi
  sleep 2
done
"$XAMPP/bin/mysqladmin" --protocol=tcp -h127.0.0.1 -uroot ping --silent
"$XAMPP/bin/php" -l "$ROOT/install.php"
"$XAMPP/bin/php" -l "$ROOT/login.php"
"$XAMPP/bin/php" -l "$ROOT/api.php"
"$XAMPP/lampp" stopapache || true
"$XAMPP/lampp" startapache
curl --fail --retry 5 --retry-connrefused --retry-delay 2 http://127.0.0.1/server-room-monitor/install.php -o /tmp/xampp-install.html
grep -q 'تم تجهيز قاعدة البيانات بنجاح' /tmp/xampp-install.html || { cat /tmp/xampp-install.html; exit 1; }
"$XAMPP/lampp" status
echo 'XAMPP installation and database initialization succeeded.'
echo 'Open port 80 and append /server-room-monitor/ to the forwarded URL.'
