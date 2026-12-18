(() => {
const C=window.IDM_CONFIG||{}, $=id=>document.getElementById(id);
const sb=window.supabase?.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY);
const currency=C.CURRENCY||"₹";
let products=[],cart=JSON.parse(localStorage.getItem("idm_cart")||"[]"),active="all",lang=localStorage.getItem("idm_lang")||"bn",settings={store_name:"International Dates Market",whatsapp:C.DEFAULT_WHATSAPP||"",delivery_charge:30,free_delivery_min_kg:2,delivery_enabled:true},user=null;
const dict={bn:{shop:"দোকান",delivery:"ডেলিভারি",contact:"যোগাযোগ",account:"অ্যাকাউন্ট",cart:"কার্ট",shopNow:"এখনই কেনাকাটা করুন",ourProducts:"OUR PRODUCTS",shopByCategory:"ক্যাটাগরি অনুযায়ী কেনাকাটা",chooseFresh:"আপনার পছন্দের পণ্য বেছে নিন",openNow:"অর্ডার নেওয়া হচ্ছে",deliveryTitle:"আপনার দরজায় পৌঁছে যাবে",trackOrder:"অর্ডার ট্র্যাক করুন",track:"ট্র্যাক",contactTitle:"আমরা সাহায্য করতে প্রস্তুত",yourCart:"আপনার কার্ট",checkout:"চেকআউট",fullName:"নাম",phone:"মোবাইল নম্বর",address:"সম্পূর্ণ ঠিকানা",notes:"নোট (ঐচ্ছিক)",placeOrder:"অর্ডার নিশ্চিত করুন (COD)"},en:{shop:"Shop",delivery:"Delivery",contact:"Contact",account:"Account",cart:"Cart",shopNow:"Shop Now",ourProducts:"OUR PRODUCTS",shopByCategory:"Shop by category",chooseFresh:"Choose your favourite products",openNow:"Taking orders",deliveryTitle:"Delivered to your doorstep",trackOrder:"Track your order",track:"Track",contactTitle:"We are ready to help",yourCart:"Your cart",checkout:"Checkout",fullName:"Full name",phone:"Mobile number",address:"Full address",notes:"Notes (optional)",placeOrder:"Confirm order (COD)"}};
const tr=k=>dict[lang][k]||k, money=n=>currency+Number(n||0).toFixed(2), esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function modal(id,on){$(id).classList.toggle("show",on)}
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>modal(b.dataset.close,false));
function say(msg){alert(msg)}
async function init(){if(!sb||C.SUPABASE_URL.includes("YOUR-PROJECT")){$("productGrid").innerHTML='<p class="notice">প্রথমে config.js-এ Supabase URL এবং publishable/anon key বসান। README-BN.txt দেখুন।</p>';return}
const {data:{session}}=await sb.auth.getSession();user=session?.user||null;
await loadSettings();await loadProducts();renderCart();renderLang();sb.auth.onAuthStateChange((_e,s)=>{user=s?.user||null});}
async function loadSettings(){let {data}=await sb.from("store_settings").select("*").eq("id",1).maybeSingle();if(data)settings={...settings,...data};let {data:c}=await sb.from("site_content").select("*").eq("id",1).maybeSingle();if(c){$("announcement").textContent=c.announcement||$("announcement").textContent;$("heroTitle").innerHTML=esc(c.hero_title||"আপনার পরিবারের জন্য <em>বিশ্বস্ত বাজার</em>").replace("বিশ্বস্ত বাজার","<em>বিশ্বস্ত বাজার</em>");$("heroText").textContent=c.hero_text||$("heroText").textContent;$("heroEyebrow").textContent=c.hero_eyebrow||"INTERNATIONAL DATES MARKET";$("heroImage").src=c.hero_image||$("heroImage").src;$("footerText").textContent=c.footer_text||"© International Dates Market";if(c.logo_url){$("logo").src=c.logo_url;$("logo").hidden=false;$("brandMark").hidden=true}if(c.menu_json?.length)$("mainNav").innerHTML=c.menu_json.map(x=>`<a href="${esc(x.href)}">${esc(x.label)}</a>`).join("")}
$("storeName").textContent=settings.store_name;$("storeAddress").textContent=settings.address||"";$("deliveryText").textContent=`ফ্রি ডেলিভারি: ${settings.delivery_enabled?"চালু":"বন্ধ"} | ন্যূনতম ${settings.free_delivery_min_kg} কেজি`;let n=String(settings.whatsapp||"").replace(/\D/g,"");$("whatsappLink").href=`https://wa.me/${n}`;}
const cats=[["all","সব"],["chicken","মুরগি"],["mutton","খাসি"],["eggs","ডিম"],["parts","চিকেন পার্টস"],["beef","গরুর মাংস"],["fish","মাছ"],["dry_foods","ড্রাই ফুডস"],["dates","খেজুর"],["offers","স্পেশাল অফার"]];
async function loadProducts(){let {data,error}=await sb.from("products").select("*").eq("active",true).order("sort_order");if(error){$("productGrid").textContent=error.message;return}products=data||[];renderCats();renderProducts()}
function renderCats(){$("categories").innerHTML=cats.map(([id,label])=>`<button class="cat ${active===id?"active":""}" data-cat="${id}">${lang==="en"?({all:"All",chicken:"Chicken",mutton:"Mutton",eggs:"Eggs",parts:"Chicken Parts",beef:"Beef",fish:"Fish",dry_foods:"Dry Foods",dates:"Dates",offers:"Special Offers"}[id]):label}</button>`).join("");document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{active=b.dataset.cat;renderCats();renderProducts()})}
function images(p){return [...(p.image_urls||[]),p.image_url].filter(Boolean)}
function renderProducts(){let arr=products.filter(p=>active==="all"||p.category===active);$("productGrid").innerHTML=arr.map(p=>`<article class="product-card" data-id="${esc(p.id)}"><img src="${esc(images(p)[0]||"https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=800")}" alt="${esc(p.name)}"><div class="product-info"><h3>${esc(p.name)}</h3><p>${esc(p.description||"")}</p><div class="price-line"><span class="price">${money(p.price)} / ${esc(p.unit||"কেজি")}</span><button class="add-mini">+ ${lang==="en"?"Add":"যোগ করুন"}</button></div></div></article>`).join("")||"<p>এই বিভাগে এখন কোনো পণ্য নেই।</p>";document.querySelectorAll(".product-card").forEach(el=>el.onclick=()=>openProduct(el.dataset.id))}
function openProduct(id){let p=products.find(x=>String(x.id)===String(id));if(!p)return;let imgs=images(p);$("productDetail").innerHTML=`<h2>${esc(p.name)}</h2><div class="gallery">${imgs.map(x=>`<img src="${esc(x)}">`).join("")}</div><p>${esc(p.description||"")}</p><h3 class="price">${money(p.price)} / ${esc(p.unit||"কেজি")}</h3><label>পরিমাণ<input id="detailQty" type="number" min="${p.unit==="পিস"?1:.5}" step="${p.unit==="পিস"?1:.5}" value="${p.unit==="পিস"?1:.5}"></label><button class="solid-btn full" id="detailAdd">কার্টে যোগ করুন</button>`;$("detailAdd").onclick=()=>{addCart(p.id,Number($("detailQty").value));modal("productModal",false)};modal("productModal",true)}
function addCart(id,qty){let p=products.find(x=>String(x.id)===String(id));if(!p||qty<=0)return;let row=cart.find(x=>String(x.id)===String(id));row?row.qty+=qty:cart.push({id:p.id,qty});saveCart()}
function saveCart(){localStorage.setItem("idm_cart",JSON.stringify(cart));renderCart()}
function renderCart(){$("cartCount").textContent=cart.reduce((a,x)=>a+x.qty,0);$("cartItems").innerHTML=cart.map(x=>{let p=products.find(y=>String(y.id)===String(x.id));return p?`<div class="cart-row"><span>${esc(p.name)} × ${x.qty}</span><b>${money(p.price*x.qty)}</b><button data-remove="${esc(x.id)}">×</button></div>`:""}).join("")||"<p>কার্ট খালি।</p>";let total=cart.reduce((a,x)=>a+(products.find(p=>String(p.id)===String(x.id))?.price||0)*x.qty,0);$("cartTotal").textContent="Subtotal: "+money(total);document.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{cart=cart.filter(x=>String(x.id)!==b.dataset.remove);saveCart()})}
$("openCart").onclick=()=>modal("cartModal",true);$("checkoutBtn").onclick=()=>{if(!cart.length)return say("কার্ট খালি");modal("cartModal",false);if(user){$("customerPhone").value=user.phone||""}modal("checkoutModal",true)};
$("checkoutForm").onsubmit=async e=>{e.preventDefault();if(!user){say("অর্ডার করতে আগে মোবাইল OTP দিয়ে অ্যাকাউন্টে লগইন করুন।");modal("checkoutModal",false);account();return}let lines=cart.map(x=>{let p=products.find(y=>String(y.id)===String(x.id));return p?{product_id:p.id,name:p.name,qty:x.qty,unit:p.unit,unit_price:p.price,line_total:p.price*x.qty}:null}).filter(Boolean);let subtotal=lines.reduce((a,x)=>a+x.line_total,0),kg=lines.filter(x=>x.unit==="কেজি").reduce((a,x)=>a+x.qty,0),delivery=settings.delivery_enabled&&kg<Number(settings.free_delivery_min_kg)?Number(settings.delivery_charge):0,total=subtotal+delivery;let payload={customer_id:user.id,customer_name:$("customerName").value,phone:$("customerPhone").value,address:$("customerAddress").value,notes:$("orderNotes").value,payment_method:"COD",items:lines,subtotal,delivery_fee:delivery,total,status:"Pending"};let {data,error}=await sb.from("orders").insert(payload).select("id").single();if(error)return say("অর্ডার করা যায়নি: "+error.message);cart=[];saveCart();modal("checkoutModal",false);let msg=`আপনার অর্ডার গ্রহণ করা হয়েছে। Order ID: ${data.id}`;say(msg);let wa=String(settings.whatsapp||"").replace(/\D/g,"");window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`,"_blank");};
$("trackForm").onsubmit=async e=>{e.preventDefault();let id=$("trackId").value.trim();let {data,error}=await sb.rpc("track_order_public",{p_order_id:id});$("trackResult").textContent=error?"অর্ডার পাওয়া যায়নি।":`Status: ${data?.status||"Unknown"}`};
$("accountBtn").onclick=account;

function account(){
  if(user){
    accountDashboard();
    return;
  }

  $("accountContent").innerHTML = `
    <h2>Customer Account</h2>

    <div class="stack">
      <h3>নতুন অ্যাকাউন্ট তৈরি করুন</h3>

      <label>User ID
        <input id="authUserId" type="text"
          placeholder="আপনার পছন্দের User ID"
          autocomplete="username">
      </label>

      <label>Password
        <input id="authPass" type="password"
          minlength="8" placeholder="কমপক্ষে ৮ অক্ষর"
          autocomplete="new-password">
      </label>

      <button class="solid-btn" id="registerUser">
        Registration করুন
      </button>

      <hr>

      <h3>আগের অ্যাকাউন্টে Login</h3>

      <label>User ID
        <input id="loginUserId" type="text"
          placeholder="আপনার User ID"
          autocomplete="username">
      </label>

      <label>Password
        <input id="loginPass" type="password"
          placeholder="আপনার Password"
          autocomplete="current-password">
      </label>

      <button class="solid-btn" id="userLogin">
        Login করুন
      </button>

      <p id="authMsg" class="notice"></p>
    </div>
  `;

  modal("accountModal",true);

  function makeLoginEmail(id){
    return id.trim().toLowerCase() + "@idm-login.example";
  }

  $("registerUser").onclick = async () => {
    const username = $("authUserId").value.trim();
    const password = $("authPass").value;

    if(!/^[a-zA-Z0-9_]{4,20}$/.test(username)){
      $("authMsg").textContent =
        "User ID ৪-২০ অক্ষরের হতে হবে। ইংরেজি অক্ষর, সংখ্যা ও _ ব্যবহার করুন।";
      return;
    }

    if(password.length < 8){
      $("authMsg").textContent =
        "Password কমপক্ষে ৮ অক্ষরের হতে হবে।";
      return;
    }

    const {data,error} = await sb.auth.signUp({
      email: makeLoginEmail(username),
      password,
      options: {
        data: { username: username.toLowerCase() }
      }
    });

    if(error){
      $("authMsg").textContent = error.message;
      return;
    }

    if(!data.session){
      $("authMsg").textContent =
        "Registration সম্পন্ন হয়নি। Supabase-এ Email Confirmations OFF আছে কি না পরীক্ষা করুন।";
      return;
    }

    user = data.user;
    accountDashboard();
  };

  $("userLogin").onclick = async () => {
    const username = $("loginUserId").value.trim();
    const password = $("loginPass").value;

    if(!username || !password){
      $("authMsg").textContent =
        "User ID ও Password দিন।";
      return;
    }

    const {data,error} = await sb.auth.signInWithPassword({
      email: makeLoginEmail(username),
      password
    });

    if(error){
      $("authMsg").textContent =
        "User ID অথবা Password সঠিক নয়।";
      return;
    }

    user = data.user;
    accountDashboard();
  };
}

async function accountDashboard(){let {data:orders}=await sb.from("orders").select("*").order("created_at",{ascending:false}).limit(30);$("accountContent").innerHTML=`<h2>আমার অ্যাকাউন্ট</h2><p>${esc(user.phone||"")}</p><div class="admin-actions"><button class="admin-action" id="refreshOrders">অর্ডার রিফ্রেশ</button><button class="admin-action" id="logoutCustomer">Logout</button></div><div id="myOrders">${(orders||[]).map(o=>`<div class="cart-row"><span><b>${esc(o.id)}</b><br>${esc(o.status)} · ${money(o.total)}</span>${["Pending","Confirmed"].includes(o.status)?`<button data-cancel="${o.id}">Cancel</button>`:""}</div>`).join("")||"এখনও কোনো অর্ডার নেই।"}</div>`;modal("accountModal",true);$("logoutCustomer").onclick=async()=>{await sb.auth.signOut();user=null;modal("accountModal",false)};$("refreshOrders").onclick=accountDashboard;document.querySelectorAll("[data-cancel]").forEach(b=>b.onclick=async()=>{if(!confirm("অর্ডার বাতিল করবেন?"))return;let {error}=await sb.rpc("customer_cancel_order",{p_order_id:b.dataset.cancel});if(error)say(error.message);else accountDashboard()})}
function renderLang(){document.documentElement.lang=lang;document.querySelectorAll("[data-i18n]").forEach(el=>{let k=el.dataset.i18n;if(dict[lang][k])el.textContent=tr(k)});$("langToggle").textContent=lang==="bn"?"EN":"বাংলা";renderCats();renderProducts()}
$("langToggle").onclick=()=>{lang=lang==="bn"?"en":"bn";localStorage.setItem("idm_lang",lang);renderLang()};
init();
})();
