/* POAC GitHub admin configuration. */
window.POAC_GITHUB_ADMIN_CONFIG = Object.freeze({
  apiBase: "https://api.github.com",
  maxImageBytes: 8 * 1024 * 1024,
  collections: {
    dina: [
      { id: "menu-items", title: "منتجات المنيو والأسعار", path: "data/menu-items.json", images: "images/admin-uploads" },
      { id: "menu-categories", title: "أقسام المنيو وصورها", path: "data/menu-categories.json", images: "images/admin-uploads" },
      { id: "featured", title: "المنتجات المميزة في الرئيسية", path: "data/home-featured-products.json", images: "images/admin-uploads" },
      { id: "locations", title: "الفروع والمواقع", path: "data/locations.json" }
    ],
    gdc: [
      { id: "service-items", title: "المنتجات المشتركة والصور (السعر الأساسي)", path: "GrandDryClean/data/service-items.json", images: "GrandDryClean/assets/admin-uploads", valuePrefix: "assets/admin-uploads", note: "هذا الملف لإدارة أسماء المنتجات وصورها وتصنيفاتها. تعديل السعر هنا لا يغيّر أسعار الفروع الحالية؛ عدّل سعر المنتج من ملف الفرع المطلوب." },
      { id: "zahraa-prices", title: "أسعار فرع زهراء المعادي", path: "GrandDryClean/data/branch-prices/zahraa.json", type: "branch-prices", noAdd: true, noDelete: true, note: "المنتجات نفسها في جميع الفروع. عدّل السعر هنا ليؤثر على فرع زهراء المعادي فقط." },
      { id: "mokattam-prices", title: "أسعار فرع المقطم", path: "GrandDryClean/data/branch-prices/mokattam.json", type: "branch-prices", noAdd: true, noDelete: true, note: "المنتجات نفسها في جميع الفروع. عدّل السعر هنا ليؤثر على فرع المقطم فقط." },
      { id: "tagamoa-prices", title: "أسعار فرع التجمع الأول", path: "GrandDryClean/data/branch-prices/tagamoa.json", type: "branch-prices", noAdd: true, noDelete: true, note: "المنتجات نفسها في جميع الفروع. عدّل السعر هنا ليؤثر على فرع التجمع الأول فقط." },
      { id: "service-categories", title: "تصنيفات الخدمات المشتركة", path: "GrandDryClean/data/service-categories.json" },
      { id: "ironing", title: "جدول أسعار الكي السابق (مرجعي)", path: "GrandDryClean/data/ironing-prices.json" },
      { id: "branches", title: "الفروع وبيانات التواصل لكل فرع", path: "GrandDryClean/data/branches.json", note: "حدّث بيانات كل فرع بشكل مستقل: رقم الاتصال، رقم InstaPay، رقم المحفظة، ورقم واتساب. بعد التعديل اضغط حفظ في GitHub؛ ستظهر الأرقام في صفحة الفرع نفسه بعد تحديث النشر." },
      { id: "settings", title: "بيانات المغسلة العامة", path: "GrandDryClean/data/settings.json", object: true, note: "هذه إعدادات عامة للمغسلة. أرقام InstaPay والمحفظة وواتساب والاتصال لكل فرع تُدار من قسم الفروع وبيانات التواصل لكل فرع." },
      { id: "slides", title: "صور السلايدر الرئيسية", path: "GrandDryClean/data/home-slides.json", images: "GrandDryClean/assets/slides", valuePrefix: "assets/slides" }
    ]
  }
});
