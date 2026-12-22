(() => {
"use strict";

const C = window.IDM_CONFIG || {};
const $ = id => document.getElementById(id);
const currency = C.CURRENCY || "₹";
let sb = null;
let products = [];
let cart = [];
try {
  const saved = JSON.parse(localStorage.getItem("idm_cart") || "[]");
  cart = Array.isArray(saved) ? saved : [];
} catch (_) { cart = []; }
let active = "all";
let lang = localStorage.getItem("idm_lang") || "bn";
let settings = {
  store_name: "International Dates Market",
  whatsapp: C.DEFAULT_WHATSAPP || "",
  delivery_charge: 30,
  free_delivery_min_kg: 2,
  delivery_enabled: true
};

const dict = {
  bn: {
    shop:"দোকান", delivery:"ডেলিভারি", contact:"যোগাযোগ", cart:"কার্ট",
    shopNow:"এখনই কেনাকাটা করুন", ourProducts:"আমাদের পণ্য",
    shopByCategory:"ক্যাটাগরি অনুযায়ী কেনাকাটা", chooseFresh:"আপনার পছন্দের পণ্য বেছে নিন",
    openNow:"অর্ডার নেওয়া হচ্ছে", deliveryTitle:"আপনার দরজায় পৌঁছে যাবে",
    trackOrder:"অর্ডার ট্র্যাক করুন", track:"ট্র্যাক", contactTitle:"আমরা সাহায্য করতে প্রস্তুত",
    yourCart:"আপনার কার্ট", checkout:"চেকআউট", fullName:"নাম", phone:"মোবাইল নম্বর",
    address:"সম্পূর্ণ ঠিকানা", notes:"নোট (ঐচ্ছিক)", placeOrder:"অর্ডার নিশ্চিত করুন (COD)"
  },
  en: {
    shop:"Shop", delivery:"Delivery", contact:"Contact", cart:"Cart",
    shopNow:"Shop Now", ourProducts:"OUR PRODUCTS", shopByCategory:"Shop by category",
    chooseFresh:"Choose your favourite products", openNow:"Taking orders",
    deliveryTitle:"Delivered to your doorstep", trackOrder:"Track your order",
    track:"Track", contactTitle:"We are ready to help", yourCart:"Your cart",
    checkout:"Checkout", fullName:"Full name", phone:"Mobile number",
    address:"Full address", notes:"Notes (optional)", placeOrder:"Confirm order (COD)"
  }
};
const tr = key => dict[lang]?.[key] || key;
const money = value => currency + Number(value || 0).toFixed(2);
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[ch]));
function say(message) { alert(message); }
function setText(id, value) { const el = $(id); if (el) el.textContent = value; }
function modal(id, open) { const el = $(id); if (el) el.classList.toggle("show", open); }

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => modal(button.dataset.close, false));
});

const cats = [
  ["all","সব"], ["chicken","মুরগি"], ["mutton","খাসি"], ["eggs","ডিম"],
  ["parts","চিকেন পার্টস"], ["beef","গরুর মাংস"], ["fish","মাছ"],
  ["dry_foods","ড্রাই ফুডস"], ["dates","খেজুর"], ["offers","স্পেশাল অফার"]
];
const englishCats = {
  all:"All", chicken:"Chicken", mutton:"Mutton", eggs:"Eggs", parts:"Chicken Parts",
  beef:"Beef", fish:"Fish", dry_foods:"Dry Foods", dates:"Dates", offers:"Special Offers"
};

async function init() {
  const grid = $("productGrid");
  if (!window.supabase || typeof window.supabase.createClient !== "function" ||
      !C.SUPABASE_URL || !C.SUPABASE_ANON_KEY || C.SUPABASE_URL.includes("YOUR-PROJECT") ||
      C.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE")) {
    if (grid) grid.innerHTML = '<p class="notice">প্রথমে config.js-এ Supabase URL এবং anon/publishable key বসান। README-BN.txt দেখুন।</p>';
    return;
  }
  try {
    sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
    await loadSettings();
    await loadProducts();
    renderCart();
    renderLang();
  } catch (error) {
    console.error("Website initialization error:", error);
    if (grid) grid.innerHTML = '<p class="notice">ওয়েবসাইট চালু করতে সমস্যা হয়েছে: ' + esc(error.message) + '</p>';
  }
}

async function loadSettings() {
  const settingsResult = await sb.from("store_settings").select("*").eq("id", 1).maybeSingle();
  if (settingsResult.error) console.error("Store settings error:", settingsResult.error.message);
  if (settingsResult.data) settings = { ...settings, ...settingsResult.data };

  const contentResult = await sb.from("site_content").select("*").eq("id", 1).maybeSingle();
  if (contentResult.error) console.error("Site content error:", contentResult.error.message);
  const content = contentResult.data;
  if (content) {
    setText("announcement", content.announcement || "");
    const heroTitle = $("heroTitle");
    if (heroTitle) heroTitle.textContent = content.hero_title || "আপনার পরিবারের জন্য বিশ্বস্ত বাজার";
    setText("heroText", content.hero_text || "");
    setText("heroEyebrow", content.hero_eyebrow || "INTERNATIONAL DATES MARKET");
    setText("footerText", content.footer_text || "© International Dates Market");
    if (content.hero_image && $("heroImage")) $("heroImage").src = content.hero_image;
    if (content.logo_url && $("logo")) {
      $("logo").src = content.logo_url;
      $("logo").hidden = false;
      if ($("brandMark")) $("brandMark").hidden = true;
    }
    if (Array.isArray(content.menu_json) && $("mainNav")) {
      $("mainNav").innerHTML = content.menu_json.map(item =>
        `<a href="${esc(item.href || "#")}">${esc(item.label || "")}</a>`
      ).join("");
    }
  }

  setText("storeName", settings.store_name || "International Dates Market");
  setText("storeAddress", settings.address || "");
  setText("deliveryText", `ডেলিভারি: ${settings.delivery_enabled ? "চালু" : "বন্ধ"} | ${settings.free_delivery_min_kg} কেজি বা বেশি অর্ডারে ফ্রি ডেলিভারি`);

  const whatsapp = $("whatsappLink");
  if (whatsapp) {
    const number = String(settings.whatsapp || C.DEFAULT_WHATSAPP || "").replace(/\D/g, "");
    if (number) {
      whatsapp.href = `https://wa.me/${number}`;
      whatsapp.target = "_blank";
      whatsapp.rel = "noopener noreferrer";
    } else {
      whatsapp.removeAttribute("href");
      console.warn("WhatsApp number is not configured.");
    }
  }
}

async function loadProducts() {
  const grid = $("productGrid");
  if (grid) grid.innerHTML = "<p>পণ্য লোড হচ্ছে...</p>";
  const { data, error } = await sb.from("products").select("*").eq("active", true).order("sort_order", { ascending: true });
  if (error) {
    console.error("Product loading error:", error);
    if (grid) grid.innerHTML = '<p class="notice">পণ্য লোড করা যায়নি: ' + esc(error.message) + '</p>';
    return;
  }
  products = data || [];
  renderCats();
  renderProducts();
}

function renderCats() {
  const el = $("categories");
  if (!el) return;
  el.innerHTML = cats.map(([id, label]) =>
    `<button type="button" class="cat ${active === id ? "active" : ""}" data-cat="${id}">${lang === "en" ? englishCats[id] : label}</button>`
  ).join("");
  el.querySelectorAll("[data-cat]").forEach(button => button.addEventListener("click", () => {
    active = button.dataset.cat;
    renderCats();
    renderProducts();
  }));
}

function images(product) {
  const list = Array.isArray(product.image_urls) ? product.image_urls.slice() : [];
  if (product.image_url) list.push(product.image_url);
  return [...new Set(list.filter(Boolean))];
}

function renderProducts() {
  const grid = $("productGrid");
  if (!grid) return;
  const filtered = products.filter(product => active === "all" || product.category === active);
  if (!filtered.length) {
    grid.innerHTML = "<p>এই বিভাগে এখন কোনো পণ্য নেই।</p>";
    return;
  }
  grid.innerHTML = filtered.map(product => {
    const image = images(product)[0] || "https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=800";
    return `<article class="product-card" data-id="${esc(product.id)}">
      <img src="${esc(image)}" alt="${esc(product.name)}" loading="lazy" onerror="this.style.display='none'">
      <div class="product-info"><h3>${esc(product.name)}</h3><p>${esc(product.description || "")}</p>
      <div class="price-line"><span class="price">${money(product.price)} / ${esc(product.unit || "কেজি")}</span>
      <button type="button" class="add-mini">+ ${lang === "en" ? "Add" : "যোগ করুন"}</button></div></div></article>`;
  }).join("");
  grid.querySelectorAll(".product-card").forEach(card => card.addEventListener("click", () => openProduct(card.dataset.id)));
  grid.querySelectorAll(".add-mini").forEach(button => button.addEventListener("click", event => {
    event.stopPropagation();
    openProduct(button.closest(".product-card").dataset.id);
  }));
}

function openProduct(id) {
  const product = products.find(item => String(item.id) === String(id));
  if (!product || !( $("productDetail") )) return;
  const gallery = images(product);
  $("productDetail").innerHTML = `<h2>${esc(product.name)}</h2>
    <div class="gallery">${gallery.map(src => `<img src="${esc(src)}" alt="${esc(product.name)}">`).join("")}</div>
    <p>${esc(product.description || "")}</p><h3 class="price">${money(product.price)} / ${esc(product.unit || "কেজি")}</h3>
    <label>পরিমাণ<input id="detailQty" type="number" min="${product.unit === "পিস" ? 1 : 0.5}" step="${product.unit === "পিস" ? 1 : 0.5}" value="${product.unit === "পিস" ? 1 : 0.5}"></label>
    <button class="solid-btn full" id="detailAdd">কার্টে যোগ করুন</button>`;
  $("detailAdd").onclick = () => {
    const qty = Number($("detailQty").value);
    if (!Number.isFinite(qty) || qty <= 0) return say("সঠিক পরিমাণ লিখুন।");
    addCart(product.id, qty);
    modal("productModal", false);
  };
  modal("productModal", true);
}

function addCart(id, qty) {
  const product = products.find(item => String(item.id) === String(id));
  if (!product || !Number.isFinite(qty) || qty <= 0) return;
  const row = cart.find(item => String(item.id) === String(id));
  if (row) row.qty += qty;
  else cart.push({ id: product.id, qty });
  saveCart();
  say("পণ্য কার্টে যোগ হয়েছে।");
}
function saveCart() {
  localStorage.setItem("idm_cart", JSON.stringify(cart));
  renderCart();
}
function renderCart() {
  const count = $("cartCount"), items = $("cartItems"), totalEl = $("cartTotal");
  if (!count || !items || !totalEl) return;
  count.textContent = cart.reduce((sum, item) => sum + Number(item.qty || 0), 0);
  let total = 0;
  items.innerHTML = cart.map(item => {
    const product = products.find(p => String(p.id) === String(item.id));
    if (!product) return "";
    const lineTotal = Number(product.price || 0) * Number(item.qty || 0);
    total += lineTotal;
    return `<div class="cart-row"><span>${esc(product.name)} × ${esc(item.qty)}</span><b>${money(lineTotal)}</b><button type="button" data-remove="${esc(item.id)}">×</button></div>`;
  }).join("") || "<p>কার্ট খালি।</p>";
  totalEl.textContent = "Subtotal: " + money(total);
  items.querySelectorAll("[data-remove]").forEach(button => button.addEventListener("click", () => {
    cart = cart.filter(item => String(item.id) !== button.dataset.remove);
    saveCart();
  }));
}

if ($("openCart")) $("openCart").onclick = () => modal("cartModal", true);
if ($("checkoutBtn")) $("checkoutBtn").onclick = () => {
  if (!cart.length) return say("কার্ট খালি।");
  modal("cartModal", false);
  updateCheckoutSummary();
  modal("checkoutModal", true);
};
function updateCheckoutSummary() {
  const lines = cart.map(item => {
    const p = products.find(product => String(product.id) === String(item.id));
    return p ? { product: p, qty: Number(item.qty) } : null;
  }).filter(Boolean);
  const subtotal = lines.reduce((sum, line) => sum + Number(line.product.price || 0) * line.qty, 0);
  const kg = lines.filter(line => line.product.unit === "কেজি").reduce((sum, line) => sum + line.qty, 0);
  const delivery = settings.delivery_enabled && kg < Number(settings.free_delivery_min_kg) ? Number(settings.delivery_charge) : 0;
  setText("checkoutSummary", `পণ্যের দাম: ${money(subtotal)} | ডেলিভারি: ${money(delivery)} | সর্বমোট: ${money(subtotal + delivery)}`);
}

if ($("checkoutForm")) $("checkoutForm").onsubmit = async event => {
  event.preventDefault();
  if (!cart.length) return say("কার্ট খালি।");
  const submit = $("checkoutForm").querySelector('[type="submit"]');
  if (submit) submit.disabled = true;
  try {
    const lines = cart.map(item => {
      const product = products.find(p => String(p.id) === String(item.id));
      if (!product) return null;
      const qty = Number(item.qty), price = Number(product.price);
      if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) return null;
      return { product_id: product.id, name: product.name, qty, unit: product.unit, unit_price: price, line_total: price * qty };
    }).filter(Boolean);
    if (!lines.length) return say("কার্টের পণ্য পাওয়া যাচ্ছে না।");
    const customerName = $("customerName").value.trim();
    const phone = $("customerPhone").value.trim();
    const address = $("customerAddress").value.trim();
    if (!customerName || !phone || !address) return say("নাম, মোবাইল নম্বর এবং ঠিকানা পূরণ করুন।");
    const subtotal = lines.reduce((sum, item) => sum + item.line_total, 0);
    const kg = lines.filter(item => item.unit === "কেজি").reduce((sum, item) => sum + item.qty, 0);
    const delivery = settings.delivery_enabled && kg < Number(settings.free_delivery_min_kg) ? Number(settings.delivery_charge) : 0;
    const total = subtotal + delivery;
    const payload = {
      customer_id: null,
      customer_name: customerName,
      phone,
      address,
      notes: $("orderNotes").value.trim(),
      payment_method: "COD",
      items: lines,
      subtotal,
      delivery_fee: delivery,
      total,
      status: "Pending"
    };
    // Generate the order UUID in the browser so guest checkout does not need
    // permission to read the orders table after inserting an order.
    const orderId = crypto.randomUUID();
    const { error } = await sb.from("orders").insert({ ...payload, id: orderId });
    if (error) throw error;
    cart = [];
    saveCart();
    $("checkoutForm").reset();
    modal("checkoutModal", false);
    const message = `আপনার অর্ডার গ্রহণ করা হয়েছে।\nOrder ID: ${orderId}\nনাম: ${customerName}\nমোবাইল: ${phone}\nঠিকানা: ${address}\nসর্বমোট: ${money(total)}`;
    say(`আপনার অর্ডার গ্রহণ করা হয়েছে। Order ID: ${orderId}`);
    const number = String(settings.whatsapp || C.DEFAULT_WHATSAPP || "").replace(/\D/g, "");
    if (number) window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
  } catch (error) {
    console.error("Checkout error:", error);
    say("অর্ডার করা যায়নি: " + error.message);
  } finally {
    if (submit) submit.disabled = false;
  }
};

if ($("whatsappLink")) $("whatsappLink").addEventListener("click", event => {
  const number = String(settings.whatsapp || C.DEFAULT_WHATSAPP || "").replace(/\D/g, "");
  if (!number) { event.preventDefault(); say("WhatsApp নম্বর সেট করা হয়নি।"); }
});

if ($("trackForm")) $("trackForm").onsubmit = async event => {
  event.preventDefault();
  const id = $("trackId").value.trim();
  if (!id) return say("অর্ডার আইডি লিখুন।");
  const { data, error } = await sb.rpc("track_order_public", { p_order_id: id });
  setText("trackResult", error || !data ? "অর্ডার পাওয়া যায়নি।" : "Status: " + (data.status || "Unknown"));
};

function renderLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    if (dict[lang][key]) el.textContent = tr(key);
  });
  setText("langToggle", lang === "bn" ? "EN" : "বাংলা");
  renderCats();
  renderProducts();
}
if ($("langToggle")) $("langToggle").onclick = () => {
  lang = lang === "bn" ? "en" : "bn";
  localStorage.setItem("idm_lang", lang);
  renderLang();
};

init();
})();
