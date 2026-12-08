# تشغيل XAMPP الأصلي عبر Codespaces

هذا إعداد إضافي، مستقل عن إعداد Apache وMariaDB السابق. يستخدم مثبت XAMPP Linux الرسمي بإصدار PHP 8.3.37، ويشغّل خدماته من /opt/lampp. لا يحاكي لوحة تحكم Windows.

1. افتح إنشاء Codespace من المستودع على الفرع main.
2. اختر Dev container configuration باسم XAMPP Original - Linux 8.3.37، أو المسار .devcontainer/xampp/devcontainer.json.
3. أنشئ البيئة. يقوم الإعداد بتنزيل مثبت XAMPP الرسمي وتثبيته وتشغيل Apache وMariaDB وتهيئة قاعدة البيانات تلقائياً.
4. افتح المنفذ 80 من Ports (اتركه Private) ثم أضف /server-room-monitor/ إلى رابط المتصفح.
5. سجّل الدخول بالحساب التجريبي admin / 123456.

للتحقق من الخدمة، يعرض أمر sudo /opt/lampp/lampp status حالة خدمات XAMPP. هذا الإعداد مخصص للتطوير الخاص، وليس للاستضافة العامة. لا تفتح منفذ قاعدة البيانات للعامة. لم يُختبر بناء Codespace فعلياً بعد.

إذا كانت الدكتورة تشترط لوحة XAMPP Control Panel الخاصة بنظام Windows، يلزم جهاز Windows حقيقي أو سحابي. ملفات المشروع نفسها تصلح للتشغيل عليه.
