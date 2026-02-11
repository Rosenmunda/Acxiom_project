// ============================================================
//      DATA LAYER (In-Memory Database)
// ============================================================
const DB = {
  users: [ 
    { id:'u1', name:'Alice Kumar', email:'alice@mail.com', pass:'pass123', address:'12 Park St, Kolkata', city:'Kolkata', role:'user', status:'active' } 
  ],
  vendors: [ 
    { id:'v1', name:'TechBazaar', email:'tech@baz.com', pass:'pass123', contact:'9876543210', address:'22 MG Road', status:'active' },
    { id:'v2', name:'EventPro', email:'ep@mail.com', pass:'pass123', contact:'9123456780', address:'45 Anna Nagar', status:'active' } 
  ],
  admins: [ 
    { id:'a1', email:'admin@ems.com', pass:'admin123', name:'Super Admin' } 
  ],
  products: [
    { id:'p1', vendorId:'v1', name:'LED Stage Light', price:1200, image:'💡', status:'active', category:'Lighting' },
    { id:'p2', vendorId:'v1', name:'Wireless Mic Set', price:3500, image:'🎙️', status:'active', category:'Audio' },
    { id:'p3', vendorId:'v2', name:'Event Backdrop 10x8', price:2800, image:'🎪', status:'active', category:'Decor' },
    { id:'p4', vendorId:'v2', name:'Floral Centrepiece', price:850, image:'💐', status:'active', category:'Decor' },
    { id:'p5', vendorId:'v1', name:'PA Speaker 500W', price:5200, image:'🔊', status:'active', category:'Audio' },
    { id:'p6', vendorId:'v2', name:'Photo Booth Kit', price:4500, image:'📸', status:'active', category:'Entertainment' },
  ],
  orders: [],
  cart:   [],
  requests: [],
  _session: null,
};

function getSession() { return DB._session; }
function setSession(user) { DB._session = user; }
function clearSession() { DB._session = null; }

function genId(prefix) { return prefix + Date.now(); }

// ── Cart helpers ──
function cartAdd(product) {
  const existing = DB.cart.find(i => i.productId === product.id);
  if (existing) existing.qty++;
  else DB.cart.push({ productId:product.id, qty:1 });
}
function cartRemove(productId) { DB.cart = DB.cart.filter(i => i.productId !== productId); }
function cartTotal() { return DB.cart.reduce((s,i) => { const p = DB.products.find(p=>p.id===i.productId); return s + (p?p.price*i.qty:0); }, 0); }
function cartCount() { return DB.cart.reduce((s,i) => s+i.qty, 0); }
function cartClear() { DB.cart = []; }


// ============================================================
//      APPLICATION LOGIC & CONTROLLERS
// ============================================================

let currentVendorFilter = null;

// ── NAVIGATION ──
function navigate(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(screenId);
  if (target) target.classList.add('active');

  // Auto-render on nav
  if (screenId === 'screen-user-portal')    renderUserPortal();
  if (screenId === 'screen-products')       renderProductsPage();
  if (screenId === 'screen-cart')           renderCart();
  if (screenId === 'screen-vendor-dash')    renderVendorDash();
  if (screenId === 'screen-vendor-products') renderVendorProducts();
  if (screenId === 'screen-vendor-orders') renderVendorOrders();
  if (screenId === 'screen-admin-dash')     renderAdminDash();
  if (screenId === 'screen-maintain-users')    renderUsersTable();
  if (screenId === 'screen-maintain-vendors') renderVendorsTable();
  if (screenId === 'screen-admin-orders')   renderAdminOrders();
  if (screenId === 'screen-order-status')   renderOrderStatus();
  if (screenId === 'screen-request-item')   renderRequestItem();
  if (screenId === 'screen-add-product')    resetProductForm();
}

// ── AUTH ──
function showErr(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg; el.style.display = 'block';
  setTimeout(() => el.style.display='none', 4000);
}
function validate(fields) {
  for(const [v,msg] of fields) if(!v||!v.toString().trim()) return msg;
  return null;
}

function userLogin() {
  const email = document.getElementById('ul-email').value.trim();
  const pass  = document.getElementById('ul-pass').value;
  const user  = DB.users.find(u => u.email===email && u.pass===pass);
  if (!user) return showErr('user-login-err', 'Invalid email or password.');
  if (user.status==='inactive') return showErr('user-login-err', 'Account is disabled. Contact admin.');
  setSession({...user, role:'user'});
  navigate('screen-user-portal');
}

function userSignup() {
  const name  = document.getElementById('ur-name').value.trim();
  const email = document.getElementById('ur-email').value.trim();
  const pass  = document.getElementById('ur-pass').value;
  const addr  = document.getElementById('ur-addr').value.trim();
  const city  = document.getElementById('ur-city').value.trim();
  const err = validate([[name,'Name required'],[email,'Email required'],[pass,'Password required'],[addr,'Address required'],[city,'City required']]);
  if (err) return showErr('user-reg-err', err);
  if (pass.length < 6) return showErr('user-reg-err', 'Password must be at least 6 characters.');
  if (DB.users.find(u => u.email===email)) return showErr('user-reg-err', 'Email already registered.');
  const user = { id:genId('u'), name, email, pass, address:addr, city, role:'user', status:'active' };
  DB.users.push(user);
  setSession({...user});
  navigate('screen-user-portal');
}

function vendorLogin() {
  const email = document.getElementById('vl-email').value.trim();
  const pass  = document.getElementById('vl-pass').value;
  const vendor = DB.vendors.find(v => v.email===email && v.pass===pass);
  if (!vendor) return showErr('vendor-login-err', 'Invalid credentials.');
  if (vendor.status==='inactive') return showErr('vendor-login-err', 'Account disabled. Contact admin.');
  setSession({...vendor, role:'vendor'});
  navigate('screen-vendor-dash');
}

function vendorSignup() {
  const name  = document.getElementById('vr-name').value.trim();
  const email = document.getElementById('vr-email').value.trim();
  const pass  = document.getElementById('vr-pass').value;
  const phone = document.getElementById('vr-phone').value.trim();
  const addr  = document.getElementById('vr-addr').value.trim();
  const err = validate([[name,'Business name required'],[email,'Email required'],[pass,'Password required'],[phone,'Phone required'],[addr,'Address required']]);
  if (err) return showErr('vendor-reg-err', err);
  if (pass.length < 6) return showErr('vendor-reg-err', 'Password must be at least 6 characters.');
  if (DB.vendors.find(v => v.email===email)) return showErr('vendor-reg-err', 'Email already registered.');
  const vendor = { id:genId('v'), name, email, pass, contact:phone, address:addr, role:'vendor', status:'active' };
  DB.vendors.push(vendor);
  setSession({...vendor, role:'vendor'});
  navigate('screen-vendor-dash');
}

function adminLogin() {
  const email = document.getElementById('al-email').value.trim();
  const pass  = document.getElementById('al-pass').value;
  const admin = DB.admins.find(a => a.email===email && a.pass===pass);
  if (!admin) return showErr('admin-login-err', 'Invalid admin credentials.');
  setSession({...admin, role:'admin'});
  navigate('screen-admin-dash');
}

function logout() {
  clearSession();
  DB.cart = [];
  navigate('screen-landing');
}

// ── USER PORTAL ──
function renderUserPortal() {
  const s = getSession();
  if (!s) return;
  document.getElementById('user-welcome').textContent = `Welcome, ${s.name} 🎉`;
  // Stats
  const myOrders = DB.orders.filter(o => o.userId===s.id);
  document.getElementById('user-stats').innerHTML = `
    <div class="stat-card"><div class="stat-val" style="color:var(--accent)">${DB.products.length}</div><div class="stat-lbl">Products</div></div>
    <div class="stat-card"><div class="stat-val" style="color:var(--accent2)">${DB.vendors.length}</div><div class="stat-lbl">Vendors</div></div>
    <div class="stat-card"><div class="stat-val" style="color:var(--accent3)">${myOrders.length}</div><div class="stat-lbl">My Orders</div></div>
    <div class="stat-card"><div class="stat-val" style="color:var(--warning)">${cartCount()}</div><div class="stat-lbl">Cart Items</div></div>
  `;
  // Preview products
  const preview = DB.products.filter(p=>p.status==='active').slice(0,4);
  document.getElementById('user-product-preview').innerHTML = preview.map(p => productCardHTML(p)).join('');
  updateCartBadge();
}

function productCardHTML(p) {
  const v = DB.vendors.find(v=>v.id===p.vendorId);
  return `<div class="product-card" onclick="addToCart('${p.id}')">
    <div class="product-thumb">${p.image||'📦'}</div>
    <div class="product-info">
      <div class="pname">${p.name}</div>
      <div class="pprice">₹${p.price.toLocaleString()}</div>
      <div class="pvendor">by ${v?v.name:'Unknown'}</div>
      <button class="btn btn-primary btn-sm" style="margin-top:10px;width:100%" onclick="event.stopPropagation();addToCart('${p.id}')">Add to Cart</button>
    </div>
  </div>`;
}

// ── PRODUCTS PAGE ──
function renderProductsPage() {
  currentVendorFilter = null;
  // Build vendor tabs
  const tabsEl = document.getElementById('vendor-tabs');
  tabsEl.innerHTML = `<button class="tab-btn active" onclick="filterVendor(null,this)">All Vendors</button>`;
  DB.vendors.forEach(v => {
    const btn = document.createElement('button');
    btn.className = 'tab-btn';
    btn.textContent = v.name;
    btn.onclick = function(){ filterVendor(v.id, this); };
    tabsEl.appendChild(btn);
  });
  renderProducts();
  updateCartBadge();
}

function filterVendor(vendorId, btn) {
  currentVendorFilter = vendorId;
  document.querySelectorAll('#vendor-tabs .tab-btn').forEach(b=>b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  renderProducts();
}

function renderProducts() {
  const search = (document.getElementById('product-search')||{value:''}).value.toLowerCase();
  let prods = DB.products.filter(p=>p.status==='active');
  if (currentVendorFilter) prods = prods.filter(p=>p.vendorId===currentVendorFilter);
  if (search) prods = prods.filter(p=>p.name.toLowerCase().includes(search));
  const grid = document.getElementById('products-grid');
  if (!prods.length) { grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🔍</div><p>No products found.</p></div>'; return; }
  grid.innerHTML = prods.map(p => productCardHTML(p)).join('');
  updateCartBadge();
}

// ── CART ──
function addToCart(productId) {
  const p = DB.products.find(p=>p.id===productId);
  if (!p) return;
  cartAdd(p);
  updateCartBadge();
  // quick toast
  const toast = document.createElement('div');
  toast.style.cssText = `position:fixed;bottom:24px;right:24px;background:var(--accent);color:#fff;padding:12px 20px;border-radius:10px;font-size:.9rem;z-index:999;animation:fadeIn .3s`;
  toast.textContent = `✓ ${p.name} added to cart`;
  document.body.appendChild(toast);
  setTimeout(()=>toast.remove(), 2500);
}

function updateCartBadge() {
  const c = cartCount();
  ['cart-badge','cart-badge2'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = c > 0 ? c : '';
  });
}

function showCart() { navigate('screen-cart'); }

function renderCart() {
  const container = document.getElementById('cart-items-container');
  const footer    = document.getElementById('cart-footer');
  updateCartBadge();
  if (!DB.cart.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">🛒</div><p>Your cart is empty.</p></div>';
    footer.style.display = 'none'; return;
  }
  container.innerHTML = `<div class="card">${DB.cart.map(item => {
    const p = DB.products.find(p=>p.id===item.productId);
    if (!p) return '';
    const v = DB.vendors.find(v=>v.id===p.vendorId);
    return `<div class="cart-item">
      <div class="cart-item-thumb">${p.image||'📦'}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${p.name}</div>
        <div class="cart-item-vendor">by ${v?v.name:'Unknown'}</div>
      </div>
      <div class="qty-ctrl">
        <button class="qty-btn" onclick="changeQty('${p.id}',-1)">−</button>
        <span style="min-width:24px;text-align:center">${item.qty}</span>
        <button class="qty-btn" onclick="changeQty('${p.id}',1)">+</button>
      </div>
      <div class="cart-item-price">₹${(p.price*item.qty).toLocaleString()}</div>
      <button class="btn btn-danger btn-sm" onclick="removeFromCart('${p.id}')">✕</button>
    </div>`;
  }).join('')}</div>`;
  document.getElementById('cart-grand-total').textContent = `₹${cartTotal().toLocaleString()}`;
  footer.style.display = 'block';
}

function changeQty(productId, delta) {
  const item = DB.cart.find(i=>i.productId===productId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cartRemove(productId);
  renderCart();
}
function removeFromCart(productId) { cartRemove(productId); renderCart(); }

// ── CHECKOUT ──
function renderCheckout() {
  const s = getSession();
  if (s) {
    document.getElementById('co-name').value  = s.name||'';
    document.getElementById('co-email').value = s.email||'';
    document.getElementById('co-address').value = s.address||'';
    document.getElementById('co-city').value  = s.city||'';
  }
  // Summary
  const summary = document.getElementById('checkout-summary');
  summary.innerHTML = DB.cart.map(item => {
    const p = DB.products.find(p=>p.id===item.productId);
    if (!p) return '';
    return `<div class="order-summary-item"><span>${p.name} × ${item.qty}</span><span>₹${(p.price*item.qty).toLocaleString()}</span></div>`;
  }).join('') + `<div class="order-summary-total"><span>Total</span><span>₹${cartTotal().toLocaleString()}</span></div>`;
}

function placeOrder() {
  const name    = document.getElementById('co-name').value.trim();
  const email   = document.getElementById('co-email').value.trim();
  const address = document.getElementById('co-address').value.trim();
  const city    = document.getElementById('co-city').value.trim();
  const phone   = document.getElementById('co-phone').value.trim();
  const payment = document.getElementById('co-payment').value;
  const err = validate([[name,'Name required'],[email,'Email required'],[address,'Address required'],[city,'City required'],[phone,'Phone required']]);
  if (err) return showErr('checkout-err', err);
  const s = getSession();
  const order = {
    id: genId('ord'), userId: s?s.id:'guest',
    items: JSON.parse(JSON.stringify(DB.cart)),
    total: cartTotal(),
    name, email, address, city, phone, payment,
    status: 'Received', createdAt: new Date().toLocaleString()
  };
  DB.orders.push(order);
  document.getElementById('popup-total').textContent = `₹${order.total.toLocaleString()}`;
  cartClear();
  document.getElementById('success-popup').style.display = 'flex';
}

function closeSuccess() {
  document.getElementById('success-popup').style.display = 'none';
  navigate('screen-order-status');
}

// ── ORDER STATUS ──
function renderOrderStatus() {
  const s = getSession();
  const myOrders = DB.orders.filter(o => o.userId===s?.id);
  const el = document.getElementById('order-status-list');
  if (!myOrders.length) { el.innerHTML = '<div class="empty-state"><div class="empty-icon">📦</div><p>No orders yet.</p></div>'; return; }
  const steps = ['Received','Ready for Shipping','Shipped','Delivered'];
  el.innerHTML = myOrders.slice().reverse().map(o => {
    const idx = steps.indexOf(o.status);
    const timeline = steps.map((st,i) => `<div class="status-step ${i<idx?'done':''} ${i===idx?'active':''}"><strong>${st}</strong></div>`).join('');
    return `<div class="card" style="margin-bottom:18px">
      <div style="display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:12px">
        <div><div style="font-family:'Syne',sans-serif;font-size:1rem;font-weight:700">Order #${o.id}</div>
        <div style="color:var(--text-dim);font-size:.85rem">${o.createdAt}</div></div>
        <div style="display:flex;gap:10px;align-items:center">
          <span class="badge ${o.status==='Delivered'?'badge-success':o.status==='Received'?'badge-warning':'badge-accent'}">${o.status}</span>
          <strong style="font-size:1.1rem">₹${o.total.toLocaleString()}</strong>
        </div>
      </div>
      <div class="divider"></div>
      <div class="status-timeline">${timeline}</div>
    </div>`;
  }).join('');
}

// ── REQUEST ITEM ──
function renderRequestItem() {
  const s = getSession();
  // Populate vendor dropdown
  const sel = document.getElementById('req-vendor');
  sel.innerHTML = '<option value="">Any vendor</option>' + DB.vendors.map(v=>`<option value="${v.id}">${v.name}</option>`).join('');
  // Show requests
  const myReqs = DB.requests.filter(r => r.userId===s?.id);
  const el = document.getElementById('my-requests-list');
  if (!myReqs.length) { el.innerHTML = '<div class="empty-state"><div class="empty-icon">📋</div><p>No requests submitted yet.</p></div>'; return; }
  el.innerHTML = myReqs.map(r => `<div class="card-sm" style="margin-bottom:12px">
    <div style="display:flex;justify-content:space-between"><strong>${r.name}</strong><span class="badge badge-warning">${r.status}</span></div>
    <div style="color:var(--text-dim);font-size:.85rem;margin-top:5px">${r.desc||''}</div>
    <div style="color:var(--text-faint);font-size:.78rem;margin-top:4px">Needed by ${r.date||'N/A'}</div>
  </div>`).join('');
}

function submitRequest() {
  const name = document.getElementById('req-name').value.trim();
  const desc = document.getElementById('req-desc').value.trim();
  const date = document.getElementById('req-date').value;
  if (!name) return;
  const s = getSession();
  DB.requests.push({ id:genId('req'), userId:s?.id, name, desc, date, status:'Pending' });
  document.getElementById('req-name').value = '';
  document.getElementById('req-desc').value = '';
  document.getElementById('req-date').value = '';
  document.getElementById('req-ok').style.display = 'block';
  setTimeout(()=>document.getElementById('req-ok').style.display='none', 3000);
  renderRequestItem();
}

// ── VENDOR DASHBOARD ──
function renderVendorDash() {
  const s = getSession();
  if (!s) return;
  document.getElementById('vendor-welcome').textContent = `Welcome, ${s.name}!`;
  const myProds  = DB.products.filter(p=>p.vendorId===s.id);
  const myOrders = DB.orders.filter(o => o.items.some(i => { const p=DB.products.find(p=>p.id===i.productId); return p&&p.vendorId===s.id; }));
  const revenue  = myOrders.reduce((acc,o) => acc + o.items.filter(i=>{ const p=DB.products.find(p=>p.id===i.productId); return p&&p.vendorId===s.id; }).reduce((s2,i)=>{ const p=DB.products.find(p=>p.id===i.productId); return s2+(p?p.price*i.qty:0); },0), 0);
  document.getElementById('vendor-stats').innerHTML = `
    <div class="stat-card"><div class="stat-val" style="color:var(--accent)">${myProds.length}</div><div class="stat-lbl">Products</div></div>
    <div class="stat-card"><div class="stat-val" style="color:var(--accent2)">${myOrders.length}</div><div class="stat-lbl">Orders</div></div>
    <div class="stat-card"><div class="stat-val" style="color:var(--accent3)">₹${revenue.toLocaleString()}</div><div class="stat-lbl">Revenue</div></div>
  `;
}

function renderVendorProducts() {
  const s = getSession();
  const myProds = DB.products.filter(p=>p.vendorId===s?.id);
  const el = document.getElementById('vendor-product-list');
  if (!myProds.length) { el.innerHTML = '<div class="empty-state"><div class="empty-icon">📦</div><p>No products yet.</p></div>'; return; }
  el.innerHTML = myProds.map(p => `<div class="vendor-item-row">
    <div class="item-icon">${p.image||'📦'}</div>
    <div class="item-details"><div class="item-name">${p.name}</div><div style="color:var(--text-dim);font-size:.82rem">${p.category}</div></div>
    <div class="item-price">₹${p.price.toLocaleString()}</div>
    <span class="badge ${p.status==='active'?'badge-success':'badge-danger'}">${p.status}</span>
    <div class="item-actions">
      <button class="btn btn-secondary btn-sm" onclick="editProduct('${p.id}')">Edit</button>
      <button class="btn btn-danger btn-sm" onclick="toggleProductStatus('${p.id}')">
        ${p.status==='active'?'Disable':'Enable'}
      </button>
    </div>
  </div>`).join('');
}

function resetProductForm() {
  document.getElementById('edit-product-id').value = '';
  document.getElementById('add-prod-title').textContent = 'Add New Product';
  ['ap-name','ap-price','ap-image'].forEach(id => document.getElementById(id).value='');
  document.getElementById('ap-category').value = 'Lighting';
}

function editProduct(id) {
  const p = DB.products.find(p=>p.id===id);
  if (!p) return;
  navigate('screen-add-product');
  document.getElementById('edit-product-id').value = p.id;
  document.getElementById('add-prod-title').textContent = 'Edit Product';
  document.getElementById('ap-name').value      = p.name;
  document.getElementById('ap-price').value     = p.price;
  document.getElementById('ap-category').value = p.category;
  document.getElementById('ap-image').value     = p.image;
}

function saveProduct() {
  const name     = document.getElementById('ap-name').value.trim();
  const price    = parseFloat(document.getElementById('ap-price').value);
  const category = document.getElementById('ap-category').value;
  const image    = document.getElementById('ap-image').value.trim() || '📦';
  if (!name) return showErr('add-prod-err','Product name required');
  if (!price || price<=0) return showErr('add-prod-err','Valid price required');
  const s   = getSession();
  const eid = document.getElementById('edit-product-id').value;
  if (eid) {
    const p = DB.products.find(p=>p.id===eid);
    if (p) Object.assign(p, {name,price,category,image});
  } else {
    DB.products.push({ id:genId('p'), vendorId:s.id, name, price, image, status:'active', category });
  }
  navigate('screen-vendor-products');
}

function toggleProductStatus(id) {
  const p = DB.products.find(p=>p.id===id);
  if (p) p.status = p.status==='active'?'inactive':'active';
  renderVendorProducts();
}

// ── VENDOR ORDERS ──
function renderVendorOrders() {
  const s = getSession();
  const statuses = ['Received','Ready for Shipping','Shipped','Delivered'];
  const myOrders = DB.orders.filter(o => o.items.some(i => { const p=DB.products.find(p=>p.id===i.productId); return p&&p.vendorId===s?.id; }));
  const el = document.getElementById('vendor-orders-table');
  if (!myOrders.length) { el.innerHTML='<div class="empty-state"><div class="empty-icon">🧾</div><p>No orders yet.</p></div>'; return; }
  el.innerHTML = `<div class="table-wrapper"><table><thead><tr><th>Order ID</th><th>Customer</th><th>Items</th><th>Total</th><th>Date</th><th>Status</th><th>Action</th></tr></thead><tbody>` +
    myOrders.map(o => {
      const myItems = o.items.filter(i=>{ const p=DB.products.find(p=>p.id===i.productId); return p&&p.vendorId===s.id; });
      return `<tr>
        <td style="font-family:monospace;font-size:.8rem">${o.id}</td>
        <td>${o.name}</td>
        <td>${myItems.map(i=>{ const p=DB.products.find(p=>p.id===i.productId); return p?p.name+' ×'+i.qty:''; }).join(', ')}</td>
        <td>₹${o.total.toLocaleString()}</td>
        <td style="font-size:.82rem;color:var(--text-dim)">${o.createdAt}</td>
        <td><span class="badge ${o.status==='Delivered'?'badge-success':o.status==='Received'?'badge-warning':'badge-accent'}">${o.status}</span></td>
        <td><select class="form-control" style="width:auto;padding:6px 10px;font-size:.82rem" onchange="updateOrderStatus('${o.id}',this.value)">
          ${statuses.map(st=>`<option ${o.status===st?'selected':''} value="${st}">${st}</option>`).join('')}
        </select></td>
      </tr>`;
    }).join('') + `</tbody></table></div>`;
}

function updateOrderStatus(orderId, newStatus) {
  const o = DB.orders.find(o=>o.id===orderId);
  if (o) o.status = newStatus;
}

// ── ADMIN DASHBOARD ──
function renderAdminDash() {
  document.getElementById('admin-stats').innerHTML = `
    <div class="stat-card"><div class="stat-val" style="color:var(--accent)">${DB.users.length}</div><div class="stat-lbl">Users</div></div>
    <div class="stat-card"><div class="stat-val" style="color:var(--accent2)">${DB.vendors.length}</div><div class="stat-lbl">Vendors</div></div>
    <div class="stat-card"><div class="stat-val" style="color:var(--accent3)">${DB.products.length}</div><div class="stat-lbl">Products</div></div>
    <div class="stat-card"><div class="stat-val" style="color:var(--warning)">${DB.orders.length}</div><div class="stat-lbl">Orders</div></div>
    <div class="stat-card"><div class="stat-val" style="color:var(--success)">₹${DB.orders.reduce((s,o)=>s+o.total,0).toLocaleString()}</div><div class="stat-lbl">Revenue</div></div>
  `;
}

function renderUsersTable() {
  document.getElementById('users-table').innerHTML = `<table><thead><tr><th>Name</th><th>Email</th><th>City</th><th>Status</th><th>Action</th></tr></thead><tbody>` +
    DB.users.map(u => `<tr>
      <td>${u.name}</td><td>${u.email}</td><td>${u.city||'—'}</td>
      <td><span class="badge ${u.status==='active'?'badge-success':'badge-danger'}">${u.status}</span></td>
      <td><button class="btn btn-${u.status==='active'?'danger':'success'} btn-sm" onclick="toggleUser('${u.id}')">${u.status==='active'?'Disable':'Enable'}</button></td>
    </tr>`).join('') + `</tbody></table>`;
}

function toggleUser(id) {
  const u = DB.users.find(u=>u.id===id);
  if (u) u.status = u.status==='active'?'inactive':'active';
  renderUsersTable();
}

function renderVendorsTable() {
  document.getElementById('vendors-table').innerHTML = `<table><thead><tr><th>Name</th><th>Email</th><th>Contact</th><th>Address</th><th>Status</th><th>Action</th></tr></thead><tbody>` +
    DB.vendors.map(v => `<tr>
      <td>${v.name}</td><td>${v.email}</td><td>${v.contact||'—'}</td><td>${v.address||'—'}</td>
      <td><span class="badge ${v.status==='active'?'badge-success':'badge-danger'}">${v.status}</span></td>
      <td><button class="btn btn-${v.status==='active'?'danger':'success'} btn-sm" onclick="toggleVendor('${v.id}')">${v.status==='active'?'Disable':'Enable'}</button></td>
    </tr>`).join('') + `</tbody></table>`;
}

function toggleVendor(id) {
  const v = DB.vendors.find(v=>v.id===id);
  if (v) v.status = v.status==='active'?'inactive':'active';
  renderVendorsTable();
}

function renderAdminOrders() {
  const el = document.getElementById('admin-orders-table');
  if (!DB.orders.length) { el.innerHTML='<div class="empty-state"><div class="empty-icon">📦</div><p>No orders in the system yet.</p></div>'; return; }
  el.innerHTML = `<table><thead><tr><th>Order ID</th><th>Customer</th><th>Email</th><th>Total</th><th>Payment</th><th>Date</th><th>Status</th></tr></thead><tbody>` +
    DB.orders.map(o => `<tr>
      <td style="font-family:monospace;font-size:.8rem">${o.id}</td>
      <td>${o.name}</td><td>${o.email}</td>
      <td>₹${o.total.toLocaleString()}</td>
      <td><span class="badge badge-accent">${o.payment?.toUpperCase()}</span></td>
      <td style="font-size:.82rem">${o.createdAt}</td>
      <td><span class="badge ${o.status==='Delivered'?'badge-success':o.status==='Received'?'badge-warning':'badge-accent'}">${o.status}</span></td>
    </tr>`).join('') + `</tbody></table>`;
}