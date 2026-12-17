const cfg=window.IDM_CONFIG||{},ready=!!(cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY&&window.supabase),sb=ready?supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
let products=[],cart=[],activeCategory='all',selected=null,settings={store_name:'International Dates Market',address:'Vill. Mamudpur, Pingaleshwar More, PO Jangalpur, PS Baduria, North 24 Parganas, West Bengal – 743438',whatsapp:cfg.WHATSAPP_NUMBER,delivery_enabled:true,free_delivery_min_kg:2,delivery_charge:30};
const $=id=>document.getElementById(id),money=n=>'₹'+Number(n||0).toFixed(2),escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const seed=[['chicken','তাজা মুরগি','chicken',220,'কেজি','তাজা মুরগি—পছন্দমতো কাটিং।','https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=900&q=80'],['mutton','খাসির মাংস','mutton',800,'কেজি','পরিষ্কার ও তাজা খাসির মাংস।','https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=900&q=80'],['poultry_egg','পোল্ট্রি ডিম','eggs',7,'পিস','প্রতি পিসের দাম।','https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=900&q=80'],['desi_egg','দেশি ডিম','eggs',10,'পিস','প্রতি পিসের দাম।','https://images.unsplash.com/photo-1518569656558-1f25e69d93d7?auto=format&fit=crop&w=900&q=80'],['duck_egg','হাঁসের ডিম','eggs',10,'পিস','প্রতি পিসের দাম।','https://images.unsplash.com/photo-1498654077810-12c21d4d6db8?auto=format&fit=crop&w=900&q=80'],['neck_liver_gizzard','গলা, কলিজা ও খাদ্য থলি','parts',120,'কেজি','মুরগির গলা, কলিজা ও খাদ্য থলি।','https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=900&q=80'],['skin_feet_head','ছাল, পা ও মাথা','parts',100,'কেজি','মুরগির ছাল, পা ও মাথা।','https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=900&q=80']].map(a=>({id:a[0],name:a[1],category:a[2],price:a[3],unit:a[4],description:a[5],image_url:a[6],active:true}));
async function load(){if(sb){let [{data:p,error:pe},{data:s}]=await Promise.all([sb.from('products').select('*').eq('active',true).order('sort_order'),sb.from('store_settings').select('*').eq('id',1).maybeSingle()]);products=!pe&&p?.length?p:seed;if(s)settings={...settings,...s};}else products=seed;render();$('storeName').textContent=settings.store_name;$('storeAddress').textContent=settings.address;$('storeWhatsApp').href='https://wa.me/'+settings.whatsapp;$('deliveryText').textContent=settings.delivery_enabled?`${settings.free_delivery_min_kg} কেজি বা তার বেশি মাংস নিলে ফ্রি ডেলিভারি। এর কম হলে ₹${settings.delivery_charge} চার্জ।`:'বর্তমানে ফ্রি ডেলিভারি অফার বন্ধ। ডেলিভারি চার্জ প্রযোজ্য।';}
function productImages(p){let xs=Array.isArray(p.image_urls)?p.image_urls:[];return [...new Set([...(p.image_url?[p.image_url]:[]),...xs].filter(Boolean))]}
function render(){let arr=products.filter(p=>activeCategory==='all'||p.category===activeCategory);$('productGrid').innerHTML=arr.map(p=>`<article class="product-card" data-id="${escapeHtml(p.id)}"><img src="${escapeHtml(productImages(p)[0]||p.image||'')}" alt="${escapeHtml(p.name)}" onerror="this.src='https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=900&q=80'"><div class="product-info"><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description||'')}</p><div class="price-line"><span class="price">${money(p.price)} <small>/${escapeHtml(p.unit||'কেজি')}</small></span><button class="add-mini">বেছে নিন +</button></div></div></article>`).join('')||'<p>এই বিভাগে এখন কোনো পণ্য নেই।</p>';document.querySelectorAll('.product-card').forEach(el=>el.onclick=()=>openProduct(el.dataset.id));}
document.querySelectorAll('.cat').forEach(b=>b.onclick=()=>{document.querySelectorAll('.cat').forEach(x=>x.classList.remove('active'));b.classList.add('active');activeCategory=b.dataset.cat;render()});
function modal(id,on){$(id).classList.toggle('show',on)}document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>modal(b.dataset.close,false));$('openCart').onclick=showCart;
function openProduct(id){selected=products.find(p=>String(p.id)===String(id));if(!selected)return;let meat=['chicken','mutton','parts'].includes(selected.category),extra=selected.category==='chicken'?'<div class="field"><label>মুরগির ধরন</label><select id="breed"><option>কয়লার</option><option>কক</option><option>বড়ান</option></select></div>':selected.category==='mutton'?'<div class="field"><label>খাসির ধরন</label><select id="cutType"><option>Curry Cut</option><option>Boneless</option><option>Leg</option></select></div>':'';if(meat)extra+='<div class="field"><label>কাটিং পছন্দ</label><select id="cutting"><option>ছোট</option><option selected>মাঝারি</option><option>বড়</option><option>নিজের পছন্দমতো</option></select></div>';let min=selected.unit==='পিস'?1:.5,step=min;let gallery=productImages(selected);if(!gallery.length)gallery=[selected.image||'https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=900&q=80'];$('productDetail').innerHTML=`<div class="detail-layout"><div class="gallery-wrap"><img id="galleryMain" class="gallery-main" src="${escapeHtml(gallery[0])}" alt="${escapeHtml(selected.name)}"><div class="gallery-thumbs">${gallery.map((u,i)=>`<button type="button" class="${i===0?'active':''}" data-gallery="${i}"><img src="${escapeHtml(u)}" alt="ছবি ${i+1}"></button>`).join('')}</div></div><div><span class="eyebrow">PRODUCT DETAILS</span><h2>${escapeHtml(selected.name)}</h2><p class="muted">${escapeHtml(selected.description||'')}</p><div class="detail-price">${money(selected.price)} / ${escapeHtml(selected.unit||'কেজি')}</div>${extra}<div class="field"><label>পরিমাণ (${selected.unit==='পিস'?'পিস':'কেজি'})</label><input id="qty" type="number" min="${min}" step="${step}" value="${min}"></div><p>মোট: <b id="detailTotal">${money(selected.price*min)}</b></p><button class="solid-btn" id="addToCart">কার্টে যোগ করুন</button></div></div>`;document.querySelectorAll('[data-gallery]').forEach(b=>b.onclick=()=>{let i=Number(b.dataset.gallery);$('galleryMain').src=gallery[i];document.querySelectorAll('[data-gallery]').forEach(x=>x.classList.toggle('active',x===b))});$('qty').oninput=()=>{$('detailTotal').textContent=money(selected.price*(Number($('qty').value)||0))};$('addToCart').onclick=()=>{let qty=Number($('qty').value);if(!qty||qty<min)return alert('সঠিক পরিমাণ লিখুন');let opts={};['breed','cutType','cutting'].forEach(k=>{if($(k))opts[k]=$(k).value});cart.push({product:selected,qty,opts,unit:selected.unit||'কেজি'});updateCount();modal('productModal',false);showCart()};modal('productModal',true)}
function updateCount(){$('cartCount').textContent=cart.length}
function calc(){let weight=cart.reduce((s,x)=>s+(x.unit==='কেজি'?x.qty:0),0),subtotal=cart.reduce((s,x)=>s+x.product.price*x.qty,0),delivery=0;if(settings.delivery_enabled&&weight>0&&weight<Number(settings.free_delivery_min_kg||2))delivery=Number(settings.delivery_charge||30);else if(!settings.delivery_enabled&&weight>0)delivery=Number(settings.delivery_charge||30);return{weight,subtotal,delivery,total:subtotal+delivery}}
function showCart(){let t=calc(),rows=cart.map((x,i)=>`<div class="cart-row"><div><b>${escapeHtml(x.product.name)}</b><small>${escapeHtml(Object.values(x.opts).join(' • '))} · ${x.qty} ${escapeHtml(x.unit)}</small><button class="text-btn" data-remove="${i}">সরান</button></div><b>${money(x.product.price*x.qty)}</b></div>`).join('');$('checkoutContent').innerHTML=`<span class="eyebrow">YOUR ORDER</span><h2>আপনার কার্ট</h2>${rows||'<p>কার্ট খালি। পণ্য বেছে নিন।</p>'}<div class="totals"><div class="total-line"><span>পণ্যের মূল্য</span><b>${money(t.subtotal)}</b></div><div class="total-line"><span>ডেলিভারি চার্জ</span><b>${t.delivery?money(t.delivery):'ফ্রি'}</b></div><div class="total-line grand"><span>সর্বমোট</span><span>${money(t.total)}</span></div></div>${cart.length?`<h3>ডেলিভারি ও ঠিকানার তথ্য</h3><form id="orderForm"><div class="field"><label>অর্ডার পদ্ধতি</label><select id="method"><option>Home Delivery</option><option>Store Pickup</option></select></div><div class="form-grid"><div class="field"><label>আপনার নাম *</label><input id="custName" required></div><div class="field"><label>মোবাইল নম্বর *</label><input id="phone" required inputmode="numeric" pattern="[0-9+ -]{10,15}"></div><div class="field"><label>PIN কোড *</label><input id="pin" required></div><div class="field"><label>বাড়ি/ফ্ল্যাট নম্বর *</label><input id="house" required></div><div class="field wide"><label>রাস্তা/পাড়া *</label><input id="street" required></div><div class="field"><label>গ্রাম/এলাকা *</label><input id="area" required></div><div class="field"><label>পোস্ট অফিস</label><input id="po"></div><div class="field"><label>থানা *</label><input id="ps" value="Baduria" required></div><div class="field"><label>জেলা *</label><input id="district" value="North 24 Parganas" required></div><div class="field wide"><label>ল্যান্ডমার্ক</label><input id="landmark"></div></div><div class="field"><label>পেমেন্ট পদ্ধতি</label><select id="payment"><option value="COD">Cash on Delivery</option><option value="ONLINE" ${cfg.RAZORPAY_KEY_ID?'':'disabled'}>Online Payment (গেটওয়ে সেটআপ প্রয়োজন)</option></select></div><div class="field"><label>ডেলিভারির তারিখ</label><input id="date" type="date"></div><div class="field"><label>সময়</label><select id="time"><option>সকাল ৭টা–১০টা</option><option>সকাল ১০টা–দুপুর ১টা</option><option>দুপুর ১টা–বিকেল ৫টা</option><option>বিকেল ৫টা–রাত ৯টা</option></select></div><div class="field"><label>অতিরিক্ত নির্দেশ</label><textarea id="notes" rows="2"></textarea></div><button class="solid-btn" type="submit">অর্ডার নিশ্চিত করুন (WhatsApp)</button></form>`:''}`;document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{cart.splice(+b.dataset.remove,1);updateCount();showCart()});modal('cartModal',true);let form=$('orderForm');if(form)form.onsubmit=submitOrder;}
async function submitOrder(e) {
  e.preventDefault();

  let t = calc();
  let get = id => $(id)?.value || '';

  let order = {
    customer_name: get('custName'),
    phone: get('phone'),
    method: get('method'),
    payment_method: get('payment'),
    details: {
      address: {
        pin: get('pin'),
        house: get('house'),
        street: get('street'),
        area: get('area'),
        po: get('po'),
        ps: get('ps'),
        district: get('district'),
        landmark: get('landmark')
      },
      delivery_date: get('date'),
      delivery_time: get('time'),
      notes: get('notes'),
      items: cart.map(x => ({
        product_id: x.product.id,
        name: x.product.name,
        quantity: x.qty,
        unit: x.unit,
        unit_price: x.product.price,
        options: x.opts
      })),
      subtotal: t.subtotal,
      delivery: t.delivery
    },
    total: t.total,
    status: 'Pending'
  };

  let orderId = 'LOCAL-' + Date.now();

  if (sb) {
    let { data, error } = await sb.rpc('idm_submit_order', {
      order_data: order
    });

    if (error) {
      alert('অর্ডার সেভ হয়নি: ' + error.message);
      return;
    }

    orderId = data;
  } else {
    alert('Supabase সংযোগ নেই। অর্ডার করা যাচ্ছে না।');
    return;
  }

  let msg = `INTERNATIONAL DATES MARKET — ORDER
Order ID: ${orderId}
Name: ${order.customer_name}
Phone: ${order.phone}
Payment: ${order.payment_method}
Items:
${order.details.items.map(x =>
  `${x.name} — ${x.quantity} ${x.unit} × ₹${x.unit_price}`
).join('\n')}
Subtotal: ₹${t.subtotal}
Delivery: ₹${t.delivery}
TOTAL: ₹${t.total}
Address: ${Object.values(order.details.address).join(', ')}
Delivery: ${get('date')} ${get('time')}
Notes: ${get('notes')}`;

  let wa = `https://wa.me/${settings.whatsapp || cfg.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

  window.open(wa, '_blank');

  cart = [];
  updateCount();
  modal('cartModal', false);

  alert('অর্ডার ID: ' + orderId +
    '\nএই ID দিয়ে ওয়েবসাইটে অর্ডার ট্র্যাক করতে পারবেন।');
}
