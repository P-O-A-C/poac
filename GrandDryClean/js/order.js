(() => {
  "use strict";

  const grid = document.getElementById("productsGrid");
  const tabs = document.getElementById("categoryTabs");
  const status = document.getElementById("catalogStatus");
  const expressBanner = document.getElementById("expressModeBanner");
  const EXPRESS_MODE = new URLSearchParams(window.location.search).get("express") === "1";
  const REQUESTED_CATEGORY = new URLSearchParams(window.location.search).get("category") || "";
  const BRANCH_ID = String(document.body.dataset.branch || "").trim();
  const BRANCH_PRICE_FILES = {
    zahraa: "data/branch-prices/zahraa.json",
    mokattam: "data/branch-prices/mokattam.json",
    tagamoa: "data/branch-prices/tagamoa.json"
  };
  const BRANCH_LABELS = { zahraa: "زهراء المعادي", mokattam: "المقطم", tagamoa: "التجمع الأول" };
  const BRANCH_MAPS = {
    zahraa: "https://maps.app.goo.gl/o4SEa5YtgdVmok287",
    mokattam: "https://maps.app.goo.gl/yqoUbbj5pyeP9DDD9",
    tagamoa: "https://maps.app.goo.gl/bqkd76f4tntXbjje9"
  };
  if (!grid || !tabs) return;
  if (expressBanner) expressBanner.hidden = !EXPRESS_MODE;
  if (EXPRESS_MODE) document.body.classList.add("is-express-menu");

  const FALLBACK_PRODUCTS = [
    // Approved wash & iron prices.
    ["قميص", "غسيل وكوي", 55, "shirt.jpg"],
    ["تيشيرت", "غسيل وكوي", 45, "tshirt.jpg"],
    ["بلوزة", "غسيل وكوي", 60, "blouse.jpg"],
    ["بنطلون جينز", "غسيل وكوي", 65, "trousers-jeans.jpg"],
    ["بنطلون عادى", "غسيل وكوي", 55, "trousers-gabardine.jpg"],
    ["فستان كاجوال", "غسيل وكوي", 120, "casual-dress.jpg"],
    ["جيبة", "غسيل وكوي", 60, "skirt.jpg"],
    ["عباية حريمي", "غسيل وكوي", 120, "womens-abaya.jpg"],
    ["جلابية", "غسيل وكوي", 120, "galabeya.jpg"],
    ["سويت شيرت", "غسيل وكوي", 75, "hoodie.jpg"],
    ["بلوفر", "غسيل وكوي", 80, "pullover.jpg"],
    ["هودي", "غسيل وكوي", 75, "hoodie.jpg"],
    ["بيجامة (قطعتين)", "غسيل وكوي", 90, "pajama-2-piece.jpg"],
    ["ترينج رياضي (قطعتين)", "غسيل وكوي", 90, "tracksuit-2-piece.jpg"],
    // Approved furnishings prices.
    ["بطانيه فرد", "مفروشات", 135, "furnishings/01_blanket_single.png"],
    ["بطانية (فردين)", "مفروشات", 165, "furnishings/02_blanket_double.png"],
    ["لحاف فايبر (كبير)", "مفروشات", 205, "furnishings/03_fiber_duvet_large.png"],
    ["لحاف فايبر (صغير)", "مفروشات", 150, "furnishings/04_fiber_duvet_small.png"],
    ["كوفرتة", "مفروشات", 80, "furnishings/05_quilt_coverlet.png"],
    ["مفرش سرير", "مفروشات", 60, "furnishings/06_bedspread.png"],
    ["مخدة كبيرة", "مفروشات", 160, "furnishings/07_pillow_large.png"],
    ["خددية صغيرة", "مفروشات", 90, "furnishings/08_pillow_small.png"],
    ["متر السجاد العادي", "مفروشات", 35, "carpet.jpg", "السعر للمتر الواحد"],
    ["متر السجاد شاج أو فرو", "مفروشات", 45, "carpet.jpg", "السعر للمتر الواحد"]
  ].map((row, index) => ({
    id: `fallback-${index + 1}`,
    name: row[0],
    category: row[1],
    price: row[2],
    description: row[4] || "",
    image: `assets/products/${row[3]}`
  }));

  // Local image fallback is used whenever a database URL is empty or unavailable.
  const IMAGE_BY_NAME = new Map([
    ["قميص", "shirt.jpg"], ["تيشيرت", "tshirt.jpg"], ["تي شيرت", "tshirt.jpg"],
    ["بلوزة", "blouse.jpg"], ["بنطلون جينز", "trousers-jeans.jpg"],
    ["بنطلون عادى", "trousers-gabardine.jpg"], ["بنطلون عادي", "trousers-gabardine.jpg"],
    ["بنطلون جبردين", "trousers-gabardine.jpg"], ["فستان كاجوال", "casual-dress.jpg"],
    ["جيبة", "skirt.jpg"], ["عباية حريمي", "womens-abaya.jpg"], ["جلابية", "galabeya.jpg"],
    ["سويت شيرت", "hoodie.jpg"], ["بلوفر", "pullover.jpg"], ["هودي", "hoodie.jpg"],
    ["بيجامة (قطعتين)", "pajama-2-piece.jpg"], ["بيجامة 2 قطعة", "pajama-2-piece.jpg"],
    ["ترينج رياضي (قطعتين)", "tracksuit-2-piece.jpg"], ["ترينج رياضي 2 قطعة", "tracksuit-2-piece.jpg"],
    ["بالطو جوخ", "coat-wool.jpg"], ["جاكيت جوخ", "coat-wool.jpg"],
    ["بالطو طويل", "coat-long.jpg"], ["بدلة", "suit-2-piece.jpg"],
    ["بدلة 2 قطعة", "suit-2-piece.jpg"], ["بدلة (قطعتين)", "suit-2-piece.jpg"],
    ["بدلة 3 قطع", "suit-3-piece.jpg"], ["بدلة (3 قطع)", "suit-3-piece.jpg"],
    ["جاكيت بدلة", "suit-jacket.jpg"], ["جاكيت جلد", "leather-jacket.jpg"],
    ["جاكيت", "jacket.jpg"], ["جاكيت بامب", "jacket.jpg"], ["كرافتة", "tie.jpg"],
    ["فستان زفاف", "wedding-dress.jpg"], ["فستان سواريه", "evening-dress.jpg"],
    ["طرحة", "shawl.jpg"], ["شال", "shawl.jpg"], ["سجاد", "carpet.jpg"],
    ["متر السجاد العادي", "carpet.jpg"], ["متر السجاد شاج أو فرو", "carpet.jpg"],
    ["فوطة", "towel.jpg"], ["مريلة", "apron.jpg"], ["تونيك", "tunic.jpg"],
    ["شورت جبردين", "shorts-gabardine.jpg"], ["جوارب", "socks.jpg"], ["تي بولو", "polo-shirt.jpg"]
  ]);

  const FURNISHING_IMAGES = new Map([
    ["بطانيه فرد", "furnishings/01_blanket_single.png"],
    ["بطانية فرد", "furnishings/01_blanket_single.png"],
    ["بطانية (فردين)", "furnishings/02_blanket_double.png"],
    ["بطانية فردين", "furnishings/02_blanket_double.png"],
    ["لحاف فايبر (كبير)", "furnishings/03_fiber_duvet_large.png"],
    ["لحاف فايبر كبير", "furnishings/03_fiber_duvet_large.png"],
    ["لحاف فايبر (صغير)", "furnishings/04_fiber_duvet_small.png"],
    ["لحاف فايبر صغير", "furnishings/04_fiber_duvet_small.png"],
    ["كوفرتة", "furnishings/05_quilt_coverlet.png"],
    ["مفرش سرير", "furnishings/06_bedspread.png"],
    ["مخدة كبيرة", "furnishings/07_pillow_large.png"],
    ["خددية صغيرة", "furnishings/08_pillow_small.png"],
    ["خدادية صغيرة", "furnishings/08_pillow_small.png"]
  ]);

  let products = FALLBACK_PRODUCTS;
  let managedCategories = [];
  let activeCategory = "غسيل ومكواة";

  const safe = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));

  function cleanName(value) {
    return String(value || "").trim().replace(/\s+/g, " ").replace(/[ـ]/g, "");
  }

  function categoryKey(value) {
    const name = cleanName(value).replace(/\s+/g, "");
    // The administration may store the same wash-and-iron group as
    // "غسيل وكوي", "غسيل وكي" or "غسيل و مكواة". Treat them as one group.
    if (/غسيل/.test(name) && /(كي|كوي|مكواة|مكوه)/.test(name)) return "wash-and-iron";
    if (/مكواة|كي فقط/.test(name)) return "ironing-only";
    if (/خدمةسريعة|خدمةسريع/.test(name)) return "express-service";
    return name;
  }

  function categoryKeyFromQuery(value) {
    const key = String(value || "").trim().toLowerCase();
    const aliases = {
      "wash": "wash-and-iron",
      "wash-and-iron": "wash-and-iron",
      "dry-cleaning": "تنظيفجاف",
      "drycleaning": "تنظيفجاف",
      "ironing": "ironing-only",
      "ironing-only": "ironing-only",
      "furnishings": "مفروشات"
    };
    return aliases[key] || categoryKey(value);
  }

  function canonicalCategory(value) {
    const key = categoryKey(value);
    if (key === "wash-and-iron") return "غسيل ومكواة";
    if (key === "ironing-only") return "مكواة فقط";
    return cleanName(value);
  }

  function categoryList() {
    const preferredOrder = ["غسيل ومكواة", "تنظيف جاف", "مفروشات", "مكواة فقط", "خدمة سريعة"];
    // Start with active categories from the same table used by management,
    // then include any category represented by an available product.
    const source = [...managedCategories, ...products.map(item => item.category)]
      .filter(value => categoryKey(value) !== "express-service");
    const byKey = new Map();
    source.forEach(value => {
      const display = canonicalCategory(value);
      const key = categoryKey(value);
      if (key && !byKey.has(key)) byKey.set(key, display);
    });
    const available = [...byKey.values()];
    const ordered = preferredOrder.filter(name => byKey.has(categoryKey(name)));
    available.forEach(name => {
      if (!ordered.some(existing => categoryKey(existing) === categoryKey(name))) ordered.push(name);
    });
    return ordered;
  }

  function formatAmount(value) {
    return `${new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 }).format(value)} ج.م`;
  }

  function priceMarkup(item) {
    if (item.price === null || item.price === undefined || item.price === "" || !Number.isFinite(Number(item.price))) {
      return '<strong class="service-price">السعر عند المعاينة</strong>';
    }
    const regular = Number(item.price);
    const amount = EXPRESS_MODE ? regular * 1.30 : regular;
    const perMeter = /متر السجاد/.test(cleanName(item.name)) || /للمتر|لكل متر/.test(String(item.description || ""));
    const suffix = perMeter ? " / متر" : "";
    if (EXPRESS_MODE) {
      return `<div class="service-price-block"><del>العادي: ${formatAmount(regular)}${suffix}</del><strong class="service-price service-price-express">السريع: ${formatAmount(amount)}${suffix}</strong></div>`;
    }
    return `<strong class="service-price">${formatAmount(regular)}${suffix}</strong>`;
  }

  function localImageFor(item) {
    const name = cleanName(item.name);
    const category = canonicalCategory(item.category);
    if (category === "مفروشات" && FURNISHING_IMAGES.has(name)) {
      return `assets/products/${FURNISHING_IMAGES.get(name)}`;
    }
    const direct = IMAGE_BY_NAME.get(name);
    if (direct) return `assets/products/${direct}`;
    if (category === "مفروشات" && /(سجاد|سجادة)/.test(name)) return "assets/products/carpet.jpg";
    if (category === "خدمة سريعة") return "assets/gdc-service-washing.jpg";
    return "";
  }

  function productImageMarkup(item) {
    const local = localImageFor(item);
    const remote = String(item.image || "").trim();
    const initial = remote || local;
    if (!initial) {
      return '<div class="service-image-empty" aria-hidden="true"></div>';
    }
    return `<img class="service-image" src="${safe(initial)}" data-local-fallback="${safe(local)}" alt="${safe(item.name)}" loading="lazy">`;
  }

  function attachImageFallbacks() {
    grid.querySelectorAll("img.service-image").forEach(image => {
      image.addEventListener("error", () => {
        const fallback = image.dataset.localFallback || "";
        if (fallback && image.src !== new URL(fallback, document.baseURI).href && !image.dataset.fallbackUsed) {
          image.dataset.fallbackUsed = "1";
          image.src = fallback;
          return;
        }
        image.hidden = true;
        const placeholder = image.nextElementSibling;
        if (placeholder) placeholder.hidden = false;
      }, { once: false });
    });
  }

  function renderTabs() {
    tabs.innerHTML = categoryList().map(category => `
      <button class="category-tab ${category === activeCategory ? "active" : ""}"
        type="button" data-category="${safe(category)}"
        aria-pressed="${category === activeCategory}">${safe(category)}</button>
    `).join("");

    tabs.querySelectorAll("[data-category]").forEach(button => {
      button.addEventListener("click", () => {
        activeCategory = button.dataset.category;
        render();
      });
    });
  }

  function renderProducts() {
    const menuProducts = products.filter(item => categoryKey(item.category) !== "express-service");
    const visible = menuProducts.filter(item => categoryKey(item.category) === categoryKey(activeCategory));

    if (!visible.length) {
      grid.innerHTML = '<div class="catalog-empty">لا توجد أصناف متاحة في هذا القسم حاليًا.</div>';
      return;
    }

    grid.innerHTML = visible.map(item => `
      <article class="service-card product-card">
        <div class="service-image-wrap">
          ${productImageMarkup(item)}
          <div class="service-image-empty" aria-hidden="true" hidden></div>
        </div>
        <div class="service-info">
          <h2>${safe(item.name)}</h2>
          ${priceMarkup(item)}
          ${item.description ? `<p>${safe(item.description)}</p>` : ""}
        </div>
      </article>
    `).join("");
    attachImageFallbacks();
  }

  function render() {
    renderTabs();
    renderProducts();
  }

  function normalizeProduct(row, displayCategory, branchPrice) {
    const rawPrice = branchPrice && Object.prototype.hasOwnProperty.call(branchPrice, "price") ? branchPrice.price : row.price;
    return {
      id: String(row.id || `${row.category_name || ""}-${row.name || ""}`),
      name: cleanName(row.name),
      category: displayCategory || canonicalCategory(row.category_name),
      description: String(row.description || ""),
      price: rawPrice === undefined || rawPrice === null || rawPrice === "" ? null : Number(rawPrice),
      image: String(row.image_url || "").trim() || localImageFor({
        name: row.name,
        category: displayCategory || canonicalCategory(row.category_name)
      })
    };
  }

  render();

  async function loadManagedCatalog() {
    try {
      const requests = [
        fetch("data/service-categories.json", { cache: "no-cache" }),
        fetch("data/service-items.json", { cache: "no-cache" })
      ];
      if (BRANCH_ID) {
        if (!BRANCH_PRICE_FILES[BRANCH_ID]) throw new Error("معرف الفرع غير معروف.");
        requests.push(fetch(BRANCH_PRICE_FILES[BRANCH_ID], { cache: "no-cache" }));
      }
      const responses = await Promise.all(requests);
      const [categoryResponse, itemResponse, branchPriceResponse] = responses;
      if (!categoryResponse.ok) throw new Error(`service-categories.json: HTTP ${categoryResponse.status}`);
      if (!itemResponse.ok) throw new Error(`service-items.json: HTTP ${itemResponse.status}`);
      if (BRANCH_ID && !branchPriceResponse?.ok) throw new Error(`تعذر تحميل أسعار فرع ${BRANCH_LABELS[BRANCH_ID] || BRANCH_ID}. لا يمكن عرض أسعار الفرع بدقة الآن.`);

      const categoryRows = await categoryResponse.json();
      const itemRows = await itemResponse.json();
      const branchPriceRows = branchPriceResponse ? await branchPriceResponse.json() : [];

      managedCategories = (Array.isArray(categoryRows) ? categoryRows : [])
        .filter(row => row && row.is_active !== false)
        .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0))
        .map(row => canonicalCategory(row.name))
        .filter(Boolean);

      const displayByKey = new Map();
      managedCategories.forEach(name => {
        const key = categoryKey(name);
        if (key && !displayByKey.has(key)) displayByKey.set(key, name);
      });
      const allowed = new Set(displayByKey.keys());

      const branchPrices = new Map((Array.isArray(branchPriceRows) ? branchPriceRows : [])
        .filter(row => row && (row.item_id || row.id))
        .map(row => [String(row.item_id || row.id), row]));
      const managedProducts = (Array.isArray(itemRows) ? itemRows : [])
        .filter(row => row && row.is_active !== false)
        .filter(row => allowed.has(categoryKey(row.category_name)) && categoryKey(row.category_name) !== "express-service")
        .sort((a, b) =>
          Number(a.sort_order || 0) - Number(b.sort_order || 0) ||
          String(a.created_at || "").localeCompare(String(b.created_at || ""))
        )
        .map(row => normalizeProduct(
          row,
          displayByKey.get(categoryKey(row.category_name)) || canonicalCategory(row.category_name),
          BRANCH_ID ? branchPrices.get(String(row.id)) : null
        ));

      if (!managedProducts.length) throw new Error("لم يتم العثور على أصناف نشطة في ملفات البيانات المحلية.");

      products = managedProducts;
      if (BRANCH_ID) {
        const heading = document.getElementById("servicesHeading");
        if (heading) heading.textContent = `منيو فرع ${BRANCH_LABELS[BRANCH_ID] || "GRAND DRY CLEAN"}`;
        const intro = document.querySelector(".section-intro p");
        if (intro) intro.textContent = "المنتجات موحدة بين الفروع، والأسعار المعروضة خاصة بهذا الفرع.";
        const branchMap = document.querySelector(".order-footer a:last-child");
        if (branchMap && BRANCH_MAPS[BRANCH_ID]) {
          branchMap.href = BRANCH_MAPS[BRANCH_ID];
          branchMap.textContent = `موقع فرع ${BRANCH_LABELS[BRANCH_ID]} على الخريطة ↗`;
        }
      }
      const availableCategories = categoryList();
      const requestedKey = REQUESTED_CATEGORY ? categoryKeyFromQuery(REQUESTED_CATEGORY) : "";
      const requestedCategory = requestedKey
        ? availableCategories.find(name => categoryKey(name) === requestedKey)
        : "";
      if (requestedCategory) {
        activeCategory = requestedCategory;
      } else if (!availableCategories.some(name => categoryKey(name) === categoryKey(activeCategory))) {
        activeCategory = availableCategories[0] || "";
      }
      render();
      status.textContent = "";
      if (requestedCategory) {
        const catalog = document.getElementById("menuCatalog");
        if (catalog) catalog.scrollIntoView({ block: "start", behavior: "auto" });
      }
    } catch (error) {
      console.error("GRAND DRY CLEAN local catalogue could not be loaded:", error);
      if (BRANCH_ID) {
        products = [];
        render();
        status.textContent = `تعذر تحميل أسعار هذا الفرع. ${error.message} أعد تحميل الصفحة لاحقًا.`;
      } else {
        status.textContent = "تُعرض قائمة الأسعار الاحتياطية؛ تعذر قراءة ملفات البيانات المحلية.";
        render();
      }
    }
  }

  async function loadBranchWhatsApp() {
    const link = document.querySelector(".header-contact");
    if (!link) return;

    const fallbackNumbers = {
      zahraa: "01037626070",
      mokattam: "01121717849",
      tagamoa: "01037626070"
    };
    const branchId = String(document.body.dataset.branchId || "").trim();
    let number = fallbackNumbers[BRANCH_ID] || "";

    try {
      const response = await fetch("data/branches.json", { cache: "no-cache" });
      if (!response.ok) throw new Error(`branches.json: HTTP ${response.status}`);
      const rows = await response.json();
      const branch = (Array.isArray(rows) ? rows : []).find(row => row && row.id === branchId);
      if (branch && Object.prototype.hasOwnProperty.call(branch, "whatsapp_number")) {
        number = branch.whatsapp_number;
      }
    } catch (error) {
      console.warn("GRAND DRY CLEAN branch WhatsApp unavailable; using this branch's fallback number:", error);
    }

    const digits = String(number || "").replace(/\D/g, "");
    if (!digits) {
      link.hidden = true;
      link.removeAttribute("href");
      link.setAttribute("aria-disabled", "true");
      return;
    }
    const international = digits.startsWith("20") ? digits : digits.startsWith("0") ? `20${digits.slice(1)}` : digits;
    link.href = `https://wa.me/${international}`;
    link.hidden = false;
    link.removeAttribute("aria-disabled");
  }

  loadBranchWhatsApp();
  loadManagedCatalog();
})();
