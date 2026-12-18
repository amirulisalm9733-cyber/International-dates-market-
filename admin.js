(()=>{const C=window.IDM_CONFIG||{},$=id=>document.getElementById(id),sb=window.supabase?.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY);let session=null,allProducts=[];const msg=(s)=>$("loginMsg").textContent=s;async function boot(){if(!sb||C.SUPABASE_URL.includes("YOUR-PROJECT"))return msg("আগে config.js-এ Supabase সেটিংস বসান।");let {data}=await sb.auth.getSession();if(data.session){session=data.session;await show()}$("loginBtn").onclick=login;$("logout").onclick=async()=>{await sb.auth.signOut();location.reload()};document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>tab(b.dataset.tab));$("productForm").onsubmit=saveProduct;$("clearProduct").onclick=clearForm;$("settingsForm").onsubmit=saveSettings}
async function login(){let {data,error}=await sb.auth.signInWithPassword({email:$("email").value,password:$("password").value});if(error)return msg(error.message);session=data.session;await show()}
async function show() {
  const { data: { user }, error: userError } =
    await sb.auth.getUser();

  if (userError || !user) {
    return msg("Login যাচাই করা যায়নি: " +
      (userError?.message || "User পাওয়া যায়নি"));
  }

  const { data: admin, error: adminError } = await sb
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError) {
    return msg("Admin যাচাইয়ের Database Error: " +
      adminError.message);
  }

  if (!admin) {
  return msg(
    "Admin Check Failed\n" +
    "Logged-in ID: " + user.id + "\n" +
    "Database Error: " + (adminError?.message || "None") + "\n" +
    "Admin Record: " + JSON.stringify(admin)
  );
}

  session = (await sb.auth.getSession()).data.session;

  $("login").hidden = true;
  $("dashboard").hidden = false;
  $("logout").hidden = false;

  await Promise.all([
    loadProducts(),
    loadOrders(),
    loadSettings()
  ]);
}
function tab(name){document.querySelectorAll("[id^=tab-]").forEach(x=>x.hidden=true);$("tab-"+name).hidden=false;document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x.dataset.tab===name));if(name==="orders")loadOrders()}
async function loadProducts(){let {data}=await sb.from("products").select("*").order("sort_order");allProducts=data||[];$("productsList").innerHTML=allProducts.map(p=>`<div class="admin-item"><img src="${(p.image_urls||[])[0]||p.image_url||""}"><b>${p.name}</b><p>${p.category} · ₹${p.price}/${p.unit}</p><button class="admin-action" data-edit="${p.id}">Edit</button> <button class="admin-action" data-del="${p.id}">Delete</button></div>`).join("");document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>edit(b.dataset.edit));document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>remove(b.dataset.del))}
async function saveProduct(e){e.preventDefault();let id=$("pid").value,urls=[];for(let f of $("pimages").files){let path=`${Date.now()}-${Math.random().toString(36).slice(2)}-${f.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;let {error}=await sb.storage.from("idm-product-images").upload(path,f,{upsert:false});if(error)return alert(error.message);let {data}=sb.storage.from("idm-product-images").getPublicUrl(path);urls.push(data.publicUrl)}let old=allProducts.find(p=>String(p.id)===id);let payload={name:$("pname").value,category:$("pcat").value,price:Number($("pprice").value),unit:$("punit").value,description:$("pdesc").value,stock:$("pstock").value===""?null:Number($("pstock").value),sort_order:Number($("psort").value),active:true};if(urls.length)payload.image_urls=[...(old?.image_urls||[]),...urls];let q=id?sb.from("products").update(payload).eq("id",id):sb.from("products").insert({...payload,id:crypto.randomUUID()});let {error}=await q;if(error)alert(error.message);else{clearForm();loadProducts()}}
function edit(id){let p=allProducts.find(x=>String(x.id)===String(id));if(!p)return;$("pid").value=p.id;$("pname").value=p.name;$("pcat").value=p.category;$("pprice").value=p.price;$("punit").value=p.unit;$("pdesc").value=p.description||"";$("pstock").value=p.stock??"";$("psort").value=p.sort_order||0;window.scrollTo({top:0,behavior:"smooth"})}
function clearForm(){$("productForm").reset();$("pid").value=""}
async function remove(id){if(!confirm("পণ্য মুছবেন?"))return;let {error}=await sb.from("products").delete().eq("id",id);if(error)alert(error.message);else loadProducts()}
async function loadOrders(){let {data,error}=await sb.from("orders").select("*").order("created_at",{ascending:false}).limit(100);if(error){$("ordersList").textContent=error.message;return}$("ordersList").innerHTML=(data||[]).map(o=>`<div class="admin-item"><b>${o.id}</b><p>${o.customer_name} · ${o.phone} · ₹${o.total}</p><p>${o.address||""}</p><select data-status="${o.id}">${["Pending","Confirmed","Preparing","Out for delivery","Delivered","Cancelled"].map(s=>`<option ${o.status===s?"selected":""}>${s}</option>`).join("")}</select></div>`).join("");document.querySelectorAll("[data-status]").forEach(s=>s.onchange=async()=>{let {error}=await sb.from("orders").update({status:s.value}).eq("id",s.dataset.status);if(error)alert(error.message)})}
async function loadSettings(){let {data:s}=await sb.from("store_settings").select("*").eq("id",1).maybeSingle();if(s){$("sname").value=s.store_name;$("swa").value=s.whatsapp;$("saddress").value=s.address;$("scharge").value=s.delivery_charge;$("smin").value=s.free_delivery_min_kg;$("senabled").checked=s.delivery_enabled}let {data:c}=await sb.from("site_content").select("*").eq("id",1).maybeSingle();if(c){$("cannounce").value=c.announcement||"";$("ceyebrow").value=c.hero_eyebrow||"";$("ctitle").value=c.hero_title||"";$("ctext").value=c.hero_text||"";$("cimage").value=c.hero_image||"";$("clogo").value=c.logo_url||"";$("cfooter").value=c.footer_text||"";$("cmenu").value=JSON.stringify(c.menu_json||[],null,2)}}
async function saveSettings(e){e.preventDefault();let s={id:1,store_name:$("sname").value,whatsapp:$("swa").value,address:$("saddress").value,delivery_charge:Number($("scharge").value),free_delivery_min_kg:Number($("smin").value),delivery_enabled:$("senabled").checked};let c={id:1,announcement:$("cannounce").value,hero_eyebrow:$("ceyebrow").value,hero_title:$("ctitle").value,hero_text:$("ctext").value,hero_image:$("cimage").value,logo_url:$("clogo").value,footer_text:$("cfooter").value};try{c.menu_json=JSON.parse($("cmenu").value||"[]")}catch{return alert("Menu JSON সঠিক নয়")}let a=await sb.from("store_settings").upsert(s),b=await sb.from("site_content").upsert(c);if(a.error||b.error)alert(a.error?.message||b.error?.message);else alert("সেটিংস সংরক্ষিত হয়েছে")}
boot()})();
