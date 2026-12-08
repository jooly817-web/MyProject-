# نظام مراقبة غرفة الخوادم

مشروع أكاديمي بواجهة عربية RTL لمتابعة درجة الحرارة والرطوبة ومؤشر الدخان وحالة أجهزة الشبكة المركزية.

## التقنيات المستخدمة
- PHP 8.3 و Apache
- MySQL / MariaDB
- HTML وCSS وJavaScript
- VS Code

## التشغيل على XAMPP (لابتوب)
1. انسخ ملفات هذا المستودع إلى `C:\\xampp\\htdocs\\server-room-monitor`.
2. شغّل Apache وMySQL من XAMPP.
3. افتح `http://localhost/server-room-monitor/install.php` مرة واحدة.
4. افتح `http://localhost/server-room-monitor/`.

## التشغيل من الآيباد عبر GitHub Codespaces
1. من صفحة المستودع اضغط Code ثم Codespaces ثم Create codespace on main.
2. وافق على بناء الحاوية إذا طُلب ذلك وانتظر اكتمال الإعداد.
3. يتم تشغيل Apache وMariaDB داخل حاوية تطوير واحدة من إعدادات `.devcontainer`.
4. من تبويب Ports افتح المنفذ 80 عبر Open in Browser.
5. إذا لم تظهر الخدمة، افتح Terminal وشغّل `sudo bash .devcontainer/start.sh`.

> Codespaces بديل سحابي يؤدي وظائف VS Code وApache وPHP وMariaDB. ليس برنامج XAMPP الأصلي المثبت على الآيباد. إذا كانت الدكتورة تشترط XAMPP بالاسم، يلزم أخذ موافقتها على البديل السحابي أو استخدام لابتوب.

## بيانات الدخول التجريبية
- المستخدم: `admin`
- كلمة المرور: `123456`

## ملاحظة أكاديمية مهمة
الحساسات والقراءات الحالية محاكاة برمجية، وليست أجهزة فعلية موصولة. يتضمن `api.php` نقطة استقبال أولية للحساس الفعلي، لكن يلزم إعداد مفتاح سري وربط متحكم مثل ESP32 واختبار العتاد قبل وصف النظام بأنه متصل بحساسات حقيقية.

اقرأ `README_AR.txt` للتوثيق التفصيلي و`START_HERE_IPAD_AR.txt` لخطوات الآيباد.
