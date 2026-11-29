# GRAND DRY CLEAN

Customer pages: `index.html` and `order.html`.
Management: `../poac-github-admin/index.html`.
All catalog data and images are stored in the GitHub repository.


## قوائم أسعار الفروع

- `menu-zahraa.html` قائمة فرع زهراء المعادي.
- `menu-mokattam.html` قائمة فرع المقطم.
- `menu-tagamoa.html` قائمة فرع التجمع الأول.
- جميع الصفحات تستخدم المنتجات والتصنيفات والصور المشتركة من `data/service-items.json` و`data/service-categories.json`.
- أسعار كل فرع محفوظة بصورة مستقلة في `data/branch-prices/`.
- من لوحة POAC GitHub Admin اختر Grand Dry Clean ثم ملف أسعار الفرع المطلوب. حفظ الأسعار ينشئ Commit مستقلًا في GitHub.
- عند إضافة منتج جديد إلى القائمة المشتركة، يظهر في قوائم الفروع، وتبدأ أسعاره بسعر المنتج الأساسي حتى يتم تخصيص سعره لكل فرع.
