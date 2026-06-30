// ---- Estado del carrito (persistido en localStorage) ----
const CART_KEY = 'suplefenix_cart';

function getCart(){
  try{ return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch(e){ return []; }
}
function saveCart(cart){
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}
function addToCart(product, qty=1){
  const cart = getCart();
  const existing = cart.find(i=>i.id===product.id);
  if(existing){ existing.qty += qty; }
  else { cart.push({id:product.id, name:product.name, price:product.price, image:product.image, qty}); }
  saveCart(cart);
  showToast(`${product.name} agregado al carrito`);
}
function removeFromCart(id){
  saveCart(getCart().filter(i=>i.id!==id));
  renderCartDrawer();
}
function setQty(id, qty){
  const cart = getCart();
  const item = cart.find(i=>i.id===id);
  if(item){
    item.qty = Math.max(1, qty);
    saveCart(cart);
    renderCartDrawer();
  }
}
function cartTotal(){
  return getCart().reduce((sum,i)=>sum + i.price*i.qty, 0);
}
function updateCartCount(){
  const el = document.querySelector('.cart-count');
  if(el) el.textContent = getCart().reduce((n,i)=>n+i.qty,0);
}
function formatPrice(n){
  return '$' + n.toLocaleString('es-AR');
}
function showToast(msg){
  let toast = document.querySelector('.toast');
  if(!toast){
    toast = document.createElement('div');
    toast.className='toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(()=>toast.classList.remove('show'), 2200);
}

// ---- Carga de productos ----
let PRODUCTS = [];
async function loadProducts(){
  const res = await fetch('/products.json');
  PRODUCTS = await res.json();
  return PRODUCTS;
}

// ---- Render grilla de productos (home) ----
function renderProductGrid(products, container){
  container.innerHTML = products.map(p => `
    <div class="card" data-id="${p.id}">
      <a href="/product.html?id=${p.id}" class="card-media">
        <img src="${p.image}" alt="${p.name}" loading="lazy" width="400" height="400">
      </a>
      <div class="card-body">
        <span class="card-cat">${p.category}</span>
        <a href="/product.html?id=${p.id}"><h3 class="card-title">${p.name}</h3></a>
        <p class="card-desc">${p.shortDesc}</p>
        <div class="card-foot">
          <span class="price">${formatPrice(p.price)}</span>
          <button class="add-btn" aria-label="Agregar al carrito" data-add="${p.id}">+</button>
        </div>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('[data-add]').forEach(btn=>{
    btn.addEventListener('click', (e)=>{
      e.preventDefault();
      const product = products.find(p=>p.id===btn.dataset.add);
      addToCart(product);
    });
  });
}

// ---- Drawer de carrito ----
function renderCartDrawer(){
  const body = document.querySelector('.drawer-body');
  const subtotal = document.querySelector('.subtotal-amount');
  if(!body) return;
  const cart = getCart();
  if(cart.length===0){
    body.innerHTML = `<p style="color:#8a8580">Tu carrito está vacío.</p>`;
  } else {
    body.innerHTML = cart.map(i=>`
      <div class="cart-line">
        <img src="${i.image}" alt="${i.name}">
        <div class="cart-line-info">
          <strong style="font-size:0.92rem">${i.name}</strong>
          <div class="qty-controls">
            <button data-dec="${i.id}">−</button>
            <span>${i.qty}</span>
            <button data-inc="${i.id}">+</button>
            <button data-remove="${i.id}" style="margin-left:auto;color:#FF5A1F;border:none;background:none;font-size:0.8rem">Quitar</button>
          </div>
        </div>
        <span style="font-weight:700">${formatPrice(i.price*i.qty)}</span>
      </div>
    `).join('');

    body.querySelectorAll('[data-inc]').forEach(b=>b.addEventListener('click', ()=>{
      const item = getCart().find(i=>i.id===b.dataset.inc);
      setQty(b.dataset.inc, item.qty+1);
    }));
    body.querySelectorAll('[data-dec]').forEach(b=>b.addEventListener('click', ()=>{
      const item = getCart().find(i=>i.id===b.dataset.dec);
      setQty(b.dataset.dec, item.qty-1);
    }));
    body.querySelectorAll('[data-remove]').forEach(b=>b.addEventListener('click', ()=>removeFromCart(b.dataset.remove)));
  }
  if(subtotal) subtotal.textContent = formatPrice(cartTotal());
}

function initCartDrawer(){
  const overlay = document.querySelector('.drawer-overlay');
  const drawer = document.querySelector('.drawer');
  const openBtns = document.querySelectorAll('[data-open-cart]');
  const closeBtn = document.querySelector('.drawer-close');

  function open(){ renderCartDrawer(); overlay.classList.add('open'); drawer.classList.add('open'); }
  function close(){ overlay.classList.remove('open'); drawer.classList.remove('open'); }

  openBtns.forEach(b=>b.addEventListener('click',(e)=>{e.preventDefault(); open();}));
  if(closeBtn) closeBtn.addEventListener('click', close);
  if(overlay) overlay.addEventListener('click', close);
}

function injectWhatsappButton(){
  if(document.querySelector('.wa-float')) return;
  const a = document.createElement('a');
  a.href = 'https://wa.me/542622433659?text=' + encodeURIComponent('Hola! Tengo una consulta sobre un producto de SupleFenix');
  a.target = '_blank';
  a.className = 'wa-float';
  a.setAttribute('aria-label','Escribinos por WhatsApp');
  a.innerHTML = '💬';
  document.body.appendChild(a);
}

document.addEventListener('DOMContentLoaded', ()=>{
  updateCartCount();
  initCartDrawer();
  injectWhatsappButton();
});
