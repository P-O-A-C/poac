# تكامل المحافظ الرقمية — POAC WALLET v2.1.0

تدعم البنية الآن بطاقة ويب داخل POAC، وإصدار Apple Wallet بصيغة `.pkpass` عند تثبيت شهادات Apple، وإنشاء/تحديث Google Wallet عند تجهيز Issuer. لا توجد أسرار أو شهادات خاصة ضمن ملفات المستودع.

## Apple Wallet

- الخدمة: `src/services/apple-wallet.js`.
- مولّد الملفات: `passkit-generator` (MIT).
- نموذج البطاقة: `src/services/apple-pass-template.pass/`.
- نقطة إصدار البطاقة: `GET /api/public/:slug/card/:serial/apple`.
- قيمة `webServiceURL` هي `https://your-domain/apple`، ويستقبل الخادم مسارات بروتوكول Apple تحت `/apple/v1/...` وتشمل تسجيل الجهاز، إلغاء التسجيل، قائمة البطاقات المحدّثة، وتنزيل البطاقة الأحدث.
- بعد تسجيل معاملة نقاط/طوابع، يتم تحديث `last_updated_at` وإرسال APNs push للأجهزة المسجلة إذا كانت مفاتيح APNs متاحة.

متطلبات الإصدار: Apple Developer Account، وPass Type ID، وTeam ID، وشهادة Pass Type ومفتاحها الخاص، وشهادة WWDR. ضع الملفات في `secrets/` أو مسار آمن خارج المستودع، ثم عيّن:

```env
APP_URL=https://wallet.example.com
APPLE_PASS_TYPE_IDENTIFIER=pass.com.yourcompany.poac
APPLE_TEAM_IDENTIFIER=YOURTEAMID
APPLE_WWDR_CERT_PATH=./secrets/AppleWWDRCA.pem
APPLE_SIGNER_CERT_PATH=./secrets/PassCertificate.pem
APPLE_SIGNER_KEY_PATH=./secrets/PassKey.pem
APPLE_SIGNER_KEY_PASSPHRASE=
```

يجب أن يتطابق Pass Type ID وTeam ID مع الشهادة التي صدّرت من حساب Apple. يتضمن الـZIP ملف `secrets/README-AR.txt` يشرح أسماء الملفات المطلوبة. لا تضع المفاتيح الخاصة أو الشهادات في مجلد `public/` أو مستودع Git عام.

### تحديث البطاقات تلقائيًا

لإرسال إشعار تحديث Wallet بعد تغيّر الرصيد، أضف مفتاح APNs من Apple Developer:

```env
APPLE_APNS_KEY_PATH=./secrets/AuthKey_XXXXXXXXXX.p8
APPLE_APNS_KEY_ID=YOUR_APNS_KEY_ID
APPLE_APNS_ENV=production
```

خادم التطبيق يجب أن يكون متاحًا للعامة عبر HTTPS. للاختبار على أجهزة التطوير يمكن ضبط `APPLE_APNS_ENV=sandbox` بحسب نوع الشهادة وبيئة الجهاز. بدون APNs، يمكن إصدار بطاقة إذا كانت شهادة التوقيع جاهزة، لكن إشعار التحديث التلقائي غير مفعّل.

## Google Wallet

الموصل: `src/services/google-wallet.js`. يكوّن Loyalty Class وLoyalty Object ورابط Save to Google Wallet، ويحدّث رصيد النقاط/الطوابع عند معاملة جديدة إذا كانت البطاقة قد أُصدرت من قبل.

```env
GOOGLE_WALLET_ISSUER_ID=YOUR_ISSUER_ID
GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL=wallet-service@project.iam.gserviceaccount.com
GOOGLE_WALLET_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

يلزم تفعيل Google Wallet API، إعداد Issuer، منح حساب الخدمة الصلاحيات، وإكمال مراجعة/نشر فئات Loyalty قبل استخدامها على نطاق العملاء. معرّفات Class/Object تتضمن مفتاح الشركة والحساب لتجنب التصادم بين الشركات. يطلب Google رابط شعار عامًّا عبر HTTPS؛ يوجد شعار POAC في `/assets/poac-wallet-logo.png`.

## حالة الإعداد

- `GET /api/public/wallet/status` يعرض هل Google/Apple جاهزان على الخادم.
- `GET /api/wallet/status` يعرض الحالة نفسها داخل لوحة الشركة، ويعرض بشكل منفصل جاهزية تحديثات Apple.
- `APPLE` readiness تعني أن بيانات تعريف Apple وملفات التوقيع موجودة. و`appleUpdates` تتطلب HTTPS ومفتاح APNs أيضًا.
- لا يمكن تفعيل Apple أو Google بمجرد تشغيل Demo؛ يلزم قاعدة بيانات وإعدادات حقيقية على الخادم.

## مراجع التصميم والتراخيص

- `passkit-generator` لإنشاء ملف Apple Wallet الموقّع: https://github.com/alexandercerutti/passkit-generator (MIT).
- PassKit Node gRPC SDK وQuickstart المرفق من المستخدم: https://github.com/PassKit/passkit-node-grpc-sdk (MIT). Quickstart يشرح SDK والاتصال بالخدمة، لكنه ليس تطبيق SaaS متكاملًا.
- مشاريع مرجعية لبنية الولاء متعددة الشركات: https://github.com/jedo926/PassMate وhttps://github.com/sebastianrdz/Stamply. استُخدمت كمواد دراسة للأنماط المعمارية فقط، لا كاعتماد على جاهزيتها الإنتاجية.
- Google Wallet REST API: https://developers.google.com/wallet/retail/loyalty-cards.
- Apple Wallet Pass Web Service: https://developer.apple.com/documentation/walletpasses/adding-a-web-service-to-update-passes.

## حدود يجب اختبارها قبل الإنتاج

1. تشغيل الترحيلات على PostgreSQL 16 والتحقق من RLS بين شركتين بحساب قاعدة بيانات غير مالك ولا يملك `BYPASSRLS`.
2. إصدار بطاقة Apple فعلية بالشهادة الصحيحة، وتجربة تثبيتها وتسجيل الجهاز وتحديث الرصيد وإلغاء التسجيل على iPhone فعلي.
3. تجربة Google Wallet باستخدام Issuer منشور، والتحقق من أن Class/Object تمت مراجعتهما وقبول عرضهما على جهاز فعلي.
4. إضافة اختبارات تكامل تغطي فشل موفري Wallet وعدم تأثير فشلهم على دفتر معاملات الولاء.
5. مراجعة أمنية خارجية وإعداد نسخ احتياطي ومراقبة واستعادة قبل إدخال بيانات عملاء حقيقية.
