#!/usr/bin/env bash
set -euo pipefail
cd /var/www/html

# Start Apache in the cloud development container.
if ! pgrep -x apache2 >/dev/null 2>&1; then
  apache2ctl start
fi

# Wait for the MariaDB service to become available.
ready=0
for _ in $(seq 1 60); do
  if mysqladmin ping -hdb -uroot -pmariadb --silent >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 2
done

if [ "$ready" -ne 1 ]; then
  echo "تعذر الاتصال بقاعدة البيانات MariaDB. راجعي سجل خدمة db في Codespaces."
  exit 1
fi

# Install the database schema and demo account on first start (safe to rerun).
if ! curl -fsS http://127.0.0.1/install.php -o /tmp/server-room-install.html; then
  echo "تعذر فتح صفحة تثبيت قاعدة البيانات. راجعي سجل Apache."
  exit 1
fi

if grep -q 'تم تجهيز قاعدة البيانات بنجاح' /tmp/server-room-install.html; then
  echo "تم تشغيل Apache وتجهيز قاعدة بيانات نظام مراقبة غرفة الخوادم."
else
  echo "لم يكتمل تثبيت قاعدة البيانات. نتيجة صفحة التثبيت:"
  cat /tmp/server-room-install.html
  exit 1
fi
