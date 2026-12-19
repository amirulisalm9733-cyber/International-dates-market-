
(() => {
"use strict";

/* =========================================
   INTERNATIONAL DATES MARKET
   Main Website Application
========================================= */

const C = window.IDM_CONFIG || {};
const $ = id => document.getElementById(id);

const currency = C.CURRENCY || "₹";

let sb = null;
let products = [];
let cart = [];

try {
  cart = JSON.parse(localStorage.getItem("idm_cart") || "[]");
  if (!Array.isArray(cart)) cart = [];
} catch {
  cart = [];
}

let active = "all";
let lang = localStorage.getItem("idm_lang") || "bn";
let user = null;

let settings = {
  store_name: "International Dates Market",
  whatsapp: C.DEFAULT_WHATSAPP || "",
  delivery_charge: 30,
  free_delivery_min_kg: 2,
  delivery_enabled: true
};

const dict = {
  bn: {
    shop:"দোকান",
    delivery:"ডেলিভারি",
    contact:"যোগাযোগ",
    account:"অ্যাকাউন্ট",
    cart:"কার্ট",
    shopNow:"এখনই কেনাকাটা করুন",
    ourProducts:"আমাদের পণ্য",
    shopByCategory:"ক্যাটাগরি অনুযায়ী কেনাকাটা",
    chooseFresh:"আপনার পছন্দের পণ্য বেছে নিন",
    openNow:"অর্ডার নেওয়া হচ্ছে",
    deliveryTitle:"আপনার দরজায় পৌঁছে যাবে",
    trackOrder:"অর্ডার ট্র্যাক করুন",
    track:"ট্র্যাক",
    contactTitle:"আমরা সাহায্য করতে প্রস্তুত",
    yourCart:"আপনার কার্ট",
    checkout:"চেকআউট",
    fullName:"নাম",
    phone:"মোবাইল নম্বর",
    address:"সম্পূর্ণ ঠিকানা",
    notes:"নোট (ঐচ্ছিক)",
    placeOrder:"অর্ডার নিশ্চিত করুন (COD)"
  },

  en: {
    shop:"Shop",
    delivery:"Delivery",
    contact:"Contact",
    account:"Account",
    cart:"Cart",
    shopNow:"Shop Now",
    ourProducts:"OUR PRODUCTS",
    shopByCategory:"Shop by category",
    chooseFresh:"Choose your favourite products",
    openNow:"Taking orders",
    deliveryTitle:"Delivered to your doorstep",
    trackOrder:"Track your order",
    track:"Track",
    contactTitle:"We are ready to help",
    yourCart:"Your cart",
    checkout:"Checkout",
    fullName:"Full name",
    phone:"Mobile number",
    address:"Full address",
    notes:"Notes (optional)",
    placeOrder:"Confirm order (COD)"
  }
};

const tr = key => dict[lang]?.[key] || key;

const money = value =>
  currency + Number(value || 0).toFixed(2);

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  }[char]));

function say(message) {
  alert(message);
}

function modal(id, open) {
  const element = $(id);
  if (element) element.classList.toggle("show", open);
}

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = value;
}

/* =========================================
   MODAL CLOSE
========================================= */

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    modal(button.dataset.close, false);
  });
});

/* =========================================
   INITIALIZATION
========================================= */

async function init() {

  const grid = $("productGrid");

  if (
    !window.supabase ||
    typeof window.supabase.createClient !== "function" ||
    !C.SUPABASE_URL ||
    !C.SUPABASE_ANON_KEY ||
    C.SUPABASE_URL.includes("YOUR-PROJECT")
  ) {
    if (grid) {
      grid.innerHTML =
        '<p class="notice">Supabase Config সঠিকভাবে সেট করা নেই।</p>';
    }
    console.error("Supabase configuration missing.");
    return;
  }

  try {

    sb = window.supabase.createClient(
      C.SUPABASE_URL,
      C.SUPABASE_ANON_KEY
    );

    const { data, error } = await sb.auth.getSession();

    if (error) throw error;

    user = data.session?.user || null;

    // Automatic Guest Login
    if (!user) {

      const { data: guestData, error: guestError } =
        await sb.auth.signInAnonymously();

      if (guestError) throw guestError;

      user = guestData.user || null;
    }

    await loadSettings();
    await loadProducts();

    renderCart();
    renderLang();

    sb.auth.onAuthStateChange((_event, session) => {
      user = session?.user || null;
    });

    console.log("International Dates Market initialized.");

  } catch (error) {

    console.error("Initialization error:", error);

    if (grid) {
      grid.innerHTML =
        '<p class="notice">ওয়েবসাইট চালু করতে সমস্যা হচ্ছে: ' +
        esc(error.message) + '</p>';
    }
  }
}

/* =========================================
   STORE SETTINGS
========================================= */

async function loadSettings() {

  const { data, error } = await sb
    .from("store_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    console.error("Store settings error:", error.message);
  }

  if (data) {
    settings = { ...settings, ...data };
  }

  const result = await sb
    .from("site_content")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (result.error) {
    console.error("Site content error:", result.error.message);
  }

  const c = result.data;

  if (c) {

    setText("announcement", c.announcement || "");

    const heroTitle = $("heroTitle");

    if (heroTitle) {
      heroTitle.innerHTML = esc(
        c.hero_title || "আপনার পরিবারের জন্য বিশ্বস্ত বাজার"
      );
    }

    setText("heroText", c.hero_text || "");
    setText("heroEyebrow", c.hero_eyebrow || "INTERNATIONAL DATES MARKET");
    setText("footerText", c.footer_text || "© International Dates Market");

    if (c.hero_image && $("heroImage")) {
      $("heroImage").src = c.hero_image;
    }

    if (c.logo_url) {
      if ($("logo")) {
        $("logo").src = c.logo_url;
        $("logo").hidden = false;
      }

      if ($("brandMark")) {
        $("brandMark").hidden = true;
      }
    }

    if (Array.isArray(c.menu_json) && $("mainNav")) {
      $("mainNav").innerHTML = c.menu_json.map(item =>
        `<a href="${esc(item.href || "#")}">${esc(item.label || "")}</a>`
      ).join("");
    }
  }

  setText(
    "storeName",
    settings.store_name || "International Dates Market"
  );

  setText("storeAddress", settings.address || "");

  setText(
    "deliveryText",
    `ফ্রি ডেলিভারি: ${settings.delivery_enabled ? "চালু" : "বন্ধ"} | ন্যূনতম ${settings.free_delivery_min_kg} কেজি`
  );

  // WhatsApp link
  const whatsapp = $("whatsappLink");

  if (whatsapp) {
    const number = String(
      settings.whatsapp || C.DEFAULT_WHATSAPP || ""
    ).replace(/\D/g, "");

    if (number) {
      whatsapp.href = "https://wa.me/" + number;
      whatsapp.target = "_blank";
      whatsapp.rel = "noopener noreferrer";
    } else {
      whatsapp.href = "#";
      console.warn("WhatsApp number is missing.");
    }
  }
}

/* =========================================
   PRODUCT CATEGORIES
========================================= */

const cats = [
  ["all","সব"],
  ["chicken","মুরগি"],
  ["mutton","খাসি"],
  ["eggs","ডিম"],
  ["parts","চিকেন পার্টস"],
  ["beef","গরুর মাংস"],
  ["fish","মাছ"],
  ["dry_foods","ড্রাই ফুডস"],
  ["dates","খেজুর"],
  ["offers","স্পেশাল অফার"]
];

/* =========================================
   LOAD PRODUCTS FROM SUPABASE
========================================= */

async function loadProducts() {

  const grid = $("productGrid");

  if (grid) {
    grid.innerHTML = "<p>পণ্য লোড হচ্ছে...</p>";
  }

  const { data, error } = await sb
    .from("products")
    .select("*")
    .eq("active", true)
    .order("sort_order", { ascending: true });

  if (error) {

    console.error("Product loading error:", error);

    if (grid) {
      grid.innerHTML =
        '<p class="notice">পণ্য লোড করা যায়নি: ' +
        esc(error.message) + '</p>';
    }

    return;
  }

  products = data || [];

  renderCats();
  renderProducts();
}

/* =========================================
   RENDER CATEGORIES
========================================= */

function renderCats() {

  const element = $("categories");
  if (!element) return;

  const english = {
    all:"All",
    chicken:"Chicken",
    mutton:"Mutton",
    eggs:"Eggs",
    parts:"Chicken Parts",
    beef:"Beef",
    fish:"Fish",
    dry_foods:"Dry Foods",
    dates:"Dates",
    offers:"Special Offers"
  };

  element.innerHTML = cats.map(([id, label]) => `
    <button
      class="cat ${active === id ? "active" : ""}"
      data-cat="${id}">
      ${lang === "en" ? english[id] : label}
    </button>
  `).join("");

  element.querySelectorAll("[data-cat]").forEach(button => {

    button.addEventListener("click", () => {

      active = button.dataset.cat;

      renderCats();
      renderProducts();

    });

  });
}

/* =========================================
   PRODUCT IMAGES
========================================= */

function images(product) {

  let list = Array.isArray(product.image_urls)
    ? product.image_urls
    : [];

  if (product.image_url) {
    list.push(product.image_url);
  }

  return [...new Set(list.filter(Boolean))];
}

/* =========================================
   RENDER PRODUCTS
========================================= */

function renderProducts() {

  const grid = $("productGrid");
  if (!grid) return;

  const filtered = products.filter(product =>
    active === "all" || product.category === active
  );

  if (!filtered.length) {
    grid.innerHTML = "<p>এই বিভাগে এখন কোনো পণ্য নেই।</p>";
    return;
  }

  grid.innerHTML = filtered.map(product => {

    const image = images(product)[0] ||
      "https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=800";

    return `
      <article class="product-card" data-id="${esc(product.id)}">

        <img
          src="${esc(image)}"
          alt="${esc(product.name)}"
          loading="lazy"
          onerror="this.style.display='none'">

        <div class="product-info">

          <h3>${esc(product.name)}</h3>

          <p>${esc(product.description || "")}</p>

          <div class="price-line">

            <span class="price">
              ${money(product.price)} / ${esc(product.unit || "কেজি")}
            </span>

            <button type="button" class="add-mini">
              + ${lang === "en" ? "Add" : "যোগ করুন"}
            </button>

          </div>

        </div>

      </article>
    `;

  }).join("");

  grid.querySelectorAll(".product-card").forEach(card => {

    card.addEventListener("click", () => {
      openProduct(card.dataset.id);
    });

  });

  grid.querySelectorAll(".add-mini").forEach(button => {

    button.addEventListener("click", event => {

      event.stopPropagation();

      const card = button.closest(".product-card");

      openProduct(card.dataset.id);

    });

  });
}

/* =========================================
   PRODUCT DETAILS
========================================= */

function openProduct(id) {

  const product = products.find(
    item => String(item.id) === String(id)
  );

  if (!product) return;

  const element = $("productDetail");
  if (!element) return;

  const imgs = images(product);

  element.innerHTML = `

    <h2>${esc(product.name)}</h2>

    <div class="gallery">
      ${imgs.map(image => `
        <img src="${esc(image)}" alt="${esc(product.name)}">
      `).join("")}
    </div>

    <p>${esc(product.description || "")}</p>

    <h3 class="price">
      ${money(product.price)} / ${esc(product.unit || "কেজি")}
    </h3>

    <label>
      পরিমাণ

      <input
        id="detailQty"
        type="number"
        min="${product.unit === "পিস" ? 1 : 0.5}"
        step="${product.unit === "পিস" ? 1 : 0.5}"
        value="${product.unit === "পিস" ? 1 : 0.5}">
    </label>

    <button class="solid-btn full" id="detailAdd">
      কার্টে যোগ করুন
    </button>

  `;

  $("detailAdd").onclick = () => {

    const qty = Number($("detailQty").value);

    if (!Number.isFinite(qty) || qty <= 0) {
      return say("সঠিক পরিমাণ লিখুন।");
    }

    addCart(product.id, qty);

    modal("productModal", false);
  };

  modal("productModal", true);
}

/* =========================================
   CART
========================================= */

function addCart(id, qty) {

  const product = products.find(
    item => String(item.id) === String(id)
  );

  if (!product || !Number.isFinite(qty) || qty <= 0) return;

  const row = cart.find(
    item => String(item.id) === String(id)
  );

  if (row) {
    row.qty += qty;
  } else {
    cart.push({
      id: product.id,
      qty: qty
    });
  }

  saveCart();

  say("পণ্য কার্টে যোগ হয়েছে।");
}

function saveCart() {

  localStorage.setItem(
    "idm_cart",
    JSON.stringify(cart)
  );

  renderCart();
}

function renderCart() {

  const count = $("cartCount");
  const items = $("cartItems");
  const totalElement = $("cartTotal");

  if (!count || !items || !totalElement) return;

  count.textContent = cart.reduce(
    (sum, item) => sum + Number(item.qty || 0),
    0
  );

  let total = 0;

  items.innerHTML = cart.map(item => {

    const product = products.find(
      p => String(p.id) === String(item.id)
    );

    if (!product) return "";

    const lineTotal =
      Number(product.price || 0) * Number(item.qty || 0);

    total += lineTotal;

    return `
      <div class="cart-row">

        <span>
          ${esc(product.name)} × ${item.qty}
        </span>

        <b>${money(lineTotal)}</b>

        <button
          type="button"
          data-remove="${esc(item.id)}">
          ×
        </button>

      </div>
    `;

  }).join("") || "<p>কার্ট খালি।</p>";

  totalElement.textContent = "Subtotal: " + money(total);

  items.querySelectorAll("[data-remove]").forEach(button => {

    button.onclick = () => {

      cart = cart.filter(
        item => String(item.id) !== button.dataset.remove
      );

      saveCart();

    };

  });
}

/* =========================================
   CART AND CHECKOUT BUTTONS
========================================= */

if ($("openCart")) {
  $("openCart").onclick = () => modal("cartModal", true);
}

if ($("checkoutBtn")) {

  $("checkoutBtn").onclick = () => {

    if (!cart.length) {
      return say("কার্ট খালি।");
    }

    modal("cartModal", false);

    if (user && $("customerPhone")) {
      $("customerPhone").value =
        user.phone || $("customerPhone").value || "";
    }

    modal("checkoutModal", true);

  };
}

/* =========================================
   CUSTOMER CHECKOUT
========================================= */

if ($("checkoutForm")) {

  $("checkoutForm").onsubmit = async event => {

    event.preventDefault();

    if (!sb || !user) {
      return say("কাস্টমার অ্যাকাউন্ট চালু হয়নি। পেজটি Refresh করুন।");
    }

    if (!cart.length) {
      return say("কার্ট খালি।");
    }

    try {

      const lines = cart.map(item => {

        const product = products.find(
          p => String(p.id) === String(item.id)
        );

        if (!product) return null;

        const qty = Number(item.qty);
        const price = Number(product.price);

        if (!Number.isFinite(qty) || qty <= 0 ||
            !Number.isFinite(price) || price < 0) {
          return null;
        }

        return {
          product_id: product.id,
          name: product.name,
          qty: qty,
          unit: product.unit,
          unit_price: price,
          line_total: price * qty
        };

      }).filter(Boolean);

      if (!lines.length) {
        return say("কার্টের পণ্য পাওয়া যাচ্ছে না।");
      }

      const subtotal = lines.reduce(
        (sum, item) => sum + item.line_total,
        0
      );

      const kg = lines
        .filter(item => item.unit === "কেজি")
        .reduce((sum, item) => sum + item.qty, 0);

      const delivery =
        settings.delivery_enabled &&
        kg < Number(settings.free_delivery_min_kg)
          ? Number(settings.delivery_charge)
          : 0;

      const total = subtotal + delivery;

      const payload = {

        customer_id: user.id,

        customer_name: $("customerName").value.trim(),

        phone: $("customerPhone").value.trim(),

        address: $("customerAddress").value.trim(),

        notes: $("orderNotes").value.trim(),

        payment_method: "COD",

        items: lines,

        subtotal: subtotal,

        delivery_fee: delivery,

        total: total,

        status: "Pending"

      };

      if (!payload.customer_name ||
          !payload.phone ||
          !payload.address) {
        return say("নাম, মোবাইল নম্বর এবং ঠিকানা পূরণ করুন।");
      }

      const { data, error } = await sb
        .from("orders")
        .insert(payload)
        .select("id")
        .single();

      if (error) throw error;

      cart = [];

      saveCart();

      modal("checkoutModal", false);

      const message =
        `আপনার অর্ডার গ্রহণ করা হয়েছে। Order ID: ${data.id}`;

      say(message);

      const number = String(settings.whatsapp || "")
        .replace(/\D/g, "");

      if (number) {

        const url =
          `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

        window.open(url, "_blank");

      }

    } catch (error) {

      console.error("Checkout error:", error);

      say("অর্ডার করা যায়নি: " + error.message);

    }

  };

}

/* =========================================
   WHATSAPP LINK
========================================= */

if ($("whatsappLink")) {

  $("whatsappLink").addEventListener("click", event => {

    const number = String(
      settings.whatsapp || C.DEFAULT_WHATSAPP || ""
    ).replace(/\D/g, "");

    if (!number) {
      event.preventDefault();
      say("WhatsApp নম্বর সেট করা হয়নি।");
    }

  });

}

/* =========================================
   PUBLIC ORDER TRACKING
========================================= */

if ($("trackForm")) {

  $("trackForm").onsubmit = async event => {

    event.preventDefault();

    const id = $("trackId").value.trim();

    if (!id) {
      return say("অর্ডার আইডি লিখুন।");
    }

    const result = await sb.rpc(
      "track_order_public",
      { p_order_id: id }
    );

    if (result.error || !result.data) {

      setText("trackResult", "অর্ডার পাওয়া যায়নি।");

    } else {

      setText(
        "trackResult",
        "Status: " + (result.data.status || "Unknown")
      );

    }

  };

}

/* =========================================
   CUSTOMER ACCOUNT
========================================= */

if ($("accountBtn")) {
  $("accountBtn").onclick = account;
}

function account() {

  if (!user) {
    return say("অ্যাকাউন্ট চালু হচ্ছে। একটু পরে আবার চেষ্টা করুন।");
  }

  accountDashboard();
}

async function accountDashboard() {

  if (!user) return;

  const content = $("accountContent");
  if (!content) return;

  content.innerHTML = "<p>অর্ডার লোড হচ্ছে...</p>";

  modal("accountModal", true);

  const { data: orders, error } = await sb
    .from("orders")
    .select("*")
    .eq("customer_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {

    console.error("Account orders error:", error);

    content.innerHTML =
      "<p>অর্ডার লোড করা যায়নি: " + esc(error.message) + "</p>";

    return;
  }

  content.innerHTML = `

    <h2>আমার অ্যাকাউন্ট</h2>

    <p>${esc(user.phone || "Guest Customer")}</p>

    <div class="admin-actions">

      <button class="admin-action" id="refreshOrders">
        অর্ডার রিফ্রেশ
      </button>

      <button class="admin-action" id="logoutCustomer">
        Logout
      </button>

    </div>

    <div id="myOrders">

      ${(orders || []).map(order => `

        <div class="cart-row">

          <span>
            <b>${esc(order.id)}</b><br>
            ${esc(order.status)} · ${money(order.total)}
          </span>

          ${
            ["Pending", "Confirmed"].includes(order.status)
            ? `<button data-cancel="${esc(order.id)}">Cancel</button>`
            : ""
          }

        </div>

      `).join("") || "এখনও কোনো অর্ডার নেই।"}

    </div>

  `;

  $("refreshOrders").onclick = accountDashboard;

  $("logoutCustomer").onclick = async () => {

    const { error } = await sb.auth.signOut();

    if (error) {
      return say(error.message);
