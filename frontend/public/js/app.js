// ─── HarvestDirect v2.0 — Global App JS ───

const API = '';

// ─── AUTH UTILS ───
const Auth = {
  getToken: () => localStorage.getItem('hd_token'),
  getUser: () => { try { return JSON.parse(localStorage.getItem('hd_user')); } catch { return null; } },
  setAuth: (token, user) => { localStorage.setItem('hd_token', token); localStorage.setItem('hd_user', JSON.stringify(user)); },
  clearAuth: () => { localStorage.removeItem('hd_token'); localStorage.removeItem('hd_user'); },
  isLoggedIn: () => !!localStorage.getItem('hd_token'),
  isAdmin: () => { const u = Auth.getUser(); return u && u.role === 'admin'; },
  isFarmer: () => { const u = Auth.getUser(); return u && (u.role === 'farmer' || u.role === 'admin'); },
  headers: () => ({ 'Content-Type': 'application/json', 'Authorization': `Bearer ${Auth.getToken()}` })
};

// ─── API UTILS ───
async function apiFetch(url, options = {}) {
  try {
    const fetchOptions = { ...options };
    const headers = { ...Auth.headers(), ...(options.headers || {}) };
    if (fetchOptions.body && typeof fetchOptions.body === 'object' && !(fetchOptions.body instanceof FormData)) {
      fetchOptions.body = JSON.stringify(fetchOptions.body);
    }
    if (fetchOptions.body instanceof FormData) delete headers['Content-Type'];
    const res = await fetch(API + url, { ...fetchOptions, headers });
    const data = await res.json();
    if (res.status === 401) {
      Auth.clearAuth();
      const redirect = encodeURIComponent(window.location.pathname + window.location.search);
      if (!window.location.pathname.startsWith('/login')) window.location.href = `/login?redirect=${redirect}`;
    }
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data;
  } catch (err) {
    throw err;
  }
}

// ─── TOAST ───
function showToast(msg, type = 'success') {
  let cont = document.querySelector('.toast-container');
  if (!cont) { cont = document.createElement('div'); cont.className = 'toast-container'; document.body.appendChild(cont); }
  const t = document.createElement('div');
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  t.className = `toast toast-${type}`;
  t.innerHTML = `<span>${icons[type]||'✅'}</span><span>${msg}</span>`;
  cont.appendChild(t);
  setTimeout(() => { t.style.animation = 'slideIn 0.3s ease reverse'; setTimeout(() => t.remove(), 300); }, 3000);
}

function formatPrice(value) {
  const amount = Number(value);
  if (Number.isNaN(amount)) return '₹0';
  return amount.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
}

// ─── CART UTILS ───
const Cart = {
  getCount: async () => {
    if (!Auth.isLoggedIn()) {
      const lc = JSON.parse(localStorage.getItem('hd_cart') || '[]');
      return lc.reduce((s, i) => s + i.quantity, 0);
    }
    try {
      const d = await apiFetch('/api/cart');
      return (d.cart?.items || []).reduce((s, i) => s + i.quantity, 0);
    } catch { return 0; }
  },
  updateUI: async () => {
    const count = await Cart.getCount();
    document.querySelectorAll('.cart-count').forEach(el => el.textContent = count);
  },
  addItem: async (productId, qty = 1) => {
    if (!Auth.isLoggedIn()) { window.location = '/login'; return; }
    await apiFetch('/api/cart/add', { method: 'POST', body: JSON.stringify({ productId, quantity: qty }) });
    await Cart.updateUI();
    showToast('Added to cart! 🛒');
  }
};

// ─── WISHLIST UTILS ───
const Wishlist = {
  toggle: async (productId, btn) => {
    if (!Auth.isLoggedIn()) { window.location = '/login'; return; }
    try {
      const d = await apiFetch(`/api/auth/wishlist/${productId}`, { method: 'POST' });
      if (btn) { btn.classList.toggle('active', d.added); btn.textContent = d.added ? '❤️' : '🤍'; }
      showToast(d.message, 'info');
    } catch (err) { showToast(err.message, 'error'); }
  }
};

// ─── PRODUCT CARD RENDERER ───
function renderProductCard(p) {
  const disc = p.originalPrice ? Math.round((1 - p.price/p.originalPrice)*100) : 0;
  const stars = '⭐'.repeat(Math.round(p.ratings?.average || 0));
  return `
    <div class="product-card" data-id="${p._id}">
      <div class="product-image-wrap">
        <a href="/product/${p._id}">
          <img src="${p.images?.[0] || 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400'}" alt="${p.name}" loading="lazy">
        </a>
        <div class="product-badges">
          ${p.isOrganic ? '<span class="badge badge-organic">🌱 Organic</span>' : ''}
          ${p.isFeatured ? '<span class="badge badge-featured">⭐ Featured</span>' : ''}
          ${disc > 0 ? `<span class="badge badge-sale">-${disc}%</span>` : ''}
        </div>
        <button class="product-wish" onclick="Wishlist.toggle('${p._id}', this)" title="Add to wishlist">🤍</button>
      </div>
      <div class="product-info">
        <a href="/product/${p._id}" class="product-name">${p.name}</a>
        <div class="product-farmer">🌾 ${p.farmerName || 'Local Farmer'} · ${p.farmerLocation || 'India'}</div>
        <div class="product-rating">
          <span class="stars">${'⭐'.repeat(Math.round(p.ratings?.average || 4))}</span>
          <span>${(p.ratings?.average || 4).toFixed(1)}</span>
          <span class="rating-count">(${p.ratings?.count || 0})</span>
        </div>
        <div class="product-pricing">
          <span class="price-current">₹${p.price}</span>
          <span class="product-unit">/ ${p.unit}</span>
          ${p.originalPrice ? `<span class="price-original">₹${p.originalPrice}</span>` : ''}
          ${disc > 0 ? `<span class="price-discount">${disc}% off</span>` : ''}
        </div>
      </div>
      <div class="product-footer">
        ${p.stock > 0 
          ? `<button class="add-to-cart-btn" onclick="Cart.addItem('${p._id}')">🛒 Add to Cart</button>`
          : `<button class="add-to-cart-btn" style="background:var(--gray-300);cursor:not-allowed" disabled>Out of Stock</button>`
        }
      </div>
    </div>`;
}

// ─── NAV USER AREA ───
function renderNavUser() {
  const area = document.getElementById('nav-user-area');
  if (!area) return;
  const user = Auth.getUser();
  if (user) {
    const initial = user.name?.[0]?.toUpperCase() || '?';
    area.innerHTML = `
      <div style="position:relative">
        <button onclick="toggleUserMenu()" style="display:flex;align-items:center;gap:8px;background:var(--green-muted);border:none;padding:6px 14px 6px 8px;border-radius:20px;cursor:pointer;font-family:inherit">
          ${user.profileImage 
            ? `<img src="${user.profileImage}" style="width:28px;height:28px;border-radius:50%;object-fit:cover">` 
            : `<div style="width:28px;height:28px;border-radius:50%;background:var(--green-mid);color:white;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.8rem">${initial}</div>`}
          <span style="font-weight:600;font-size:0.88rem;color:var(--green-dark)">${user.name.split(' ')[0]}</span>
          <span style="color:var(--gray-500)">▾</span>
        </button>
        <div id="userDropdown" style="display:none;position:absolute;right:0;top:110%;background:white;border-radius:var(--radius);box-shadow:var(--shadow-lg);min-width:180px;overflow:hidden;border:1px solid var(--gray-200);z-index:100">
          <a href="/dashboard" style="display:block;padding:12px 16px;font-size:0.88rem;color:var(--text);font-weight:500;transition:background 0.2s" onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">👤 My Profile</a>
          <a href="/orders" style="display:block;padding:12px 16px;font-size:0.88rem;color:var(--text);font-weight:500" onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">📦 My Orders</a>
          <a href="/wishlist" style="display:block;padding:12px 16px;font-size:0.88rem;color:var(--text);font-weight:500" onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">❤️ Wishlist</a>
          ${user.role === 'farmer' || user.role === 'admin' ? `<a href="/farmer-dashboard" style="display:block;padding:12px 16px;font-size:0.88rem;color:var(--text);font-weight:500" onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">🌾 Farmer Dashboard</a>` : ''}
          ${user.role === 'admin' ? `<a href="/admin" style="display:block;padding:12px 16px;font-size:0.88rem;color:var(--text);font-weight:500" onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">⚙️ Admin Panel</a>` : ''}
          <hr style="border:none;border-top:1px solid var(--gray-200)">
          <button onclick="logout()" style="display:block;width:100%;padding:12px 16px;font-size:0.88rem;color:var(--red);font-weight:500;background:none;border:none;cursor:pointer;text-align:left;font-family:inherit" onmouseover="this.style.background='var(--gray-50)'" onmouseout="this.style.background=''">🚪 Logout</button>
        </div>
      </div>`;
  } else {
    area.innerHTML = `<a href="/login" class="btn btn-outline btn-sm">Login</a><a href="/register" class="btn btn-primary btn-sm">Register</a>`;
  }
}

function toggleUserMenu() {
  const dd = document.getElementById('userDropdown');
  if (dd) dd.style.display = dd.style.display === 'none' ? 'block' : 'none';
}
document.addEventListener('click', (e) => {
  const dd = document.getElementById('userDropdown');
  if (dd && !e.target.closest('[onclick="toggleUserMenu()"]') && !dd.contains(e.target)) dd.style.display = 'none';
});

function logout() {
  Auth.clearAuth();
  showToast('Logged out successfully', 'info');
  setTimeout(() => window.location = '/', 500);
}

// ─── MOBILE MENU ───
function setupMobileMenu() {
  const ham = document.querySelector('.hamburger');
  if (!ham) return;
  const menu = document.createElement('div');
  menu.className = 'mobile-menu';
  menu.innerHTML = `
    <button class="mobile-menu-close" onclick="closeMobileMenu()">✕</button>
    <a href="/">🏠 Home</a>
    <a href="/shop">🛒 Shop</a>
    <a href="/shop?category=organic">🌱 Organic</a>
    <a href="/shop?category=seasonal">📦 Seasonal</a>
    <a href="/cart">🛒 Cart</a>
    <a href="/wishlist">❤️ Wishlist</a>
    ${Auth.isLoggedIn() ? `<a href="/orders">📦 My Orders</a><a href="/dashboard">👤 Profile</a>` : `<a href="/login">Login</a><a href="/register">Register</a>`}
    ${Auth.isFarmer() ? `<a href="/farmer-dashboard">🌾 Farmer Dashboard</a>` : ''}
    ${Auth.isAdmin() ? `<a href="/admin">⚙️ Admin</a>` : ''}
  `;
  document.body.appendChild(menu);
  ham.onclick = () => menu.classList.add('open');
}
function closeMobileMenu() { document.querySelector('.mobile-menu')?.classList.remove('open'); }

// ─── FOOTER RENDERER ───
function renderFooter() {
  const f = document.querySelector('#main-footer');
  if (!f) return;
  f.innerHTML = `
    <footer class="footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="footer-logo">🌾 HarvestDirect</div>
            <p class="footer-desc">Connecting India's farmers directly to your kitchen. No middlemen, no cold storage — just fresh, honest produce delivered to your door.</p>
            <div style="margin-top:16px;display:flex;gap:10px">
              <a href="#" style="background:rgba(255,255,255,0.1);padding:8px 12px;border-radius:8px;font-size:0.8rem">📘 Facebook</a>
              <a href="#" style="background:rgba(255,255,255,0.1);padding:8px 12px;border-radius:8px;font-size:0.8rem">📸 Instagram</a>
            </div>
          </div>
          <div>
            <div class="footer-heading">Shop</div>
            <ul class="footer-links">
              <li><a href="/shop?category=vegetables">Vegetables</a></li>
              <li><a href="/shop?category=fruits">Fruits</a></li>
              <li><a href="/shop?category=dairy">Dairy & Eggs</a></li>
              <li><a href="/shop?category=spices">Spices</a></li>
              <li><a href="/shop?category=organic">Organic</a></li>
              <li><a href="/shop?category=seasonal">Seasonal Boxes</a></li>
            </ul>
          </div>
          <div>
            <div class="footer-heading">Account</div>
            <ul class="footer-links">
              <li><a href="/register">Register</a></li>
              <li><a href="/login">Login</a></li>
              <li><a href="/orders">My Orders</a></li>
              <li><a href="/wishlist">Wishlist</a></li>
              <li><a href="/dashboard">Profile</a></li>
              <li><a href="/register?role=farmer">Sell as Farmer</a></li>
            </ul>
          </div>
          <div>
            <div class="footer-heading">Help</div>
            <ul class="footer-links">
              <li><a href="#">FAQ</a></li>
              <li><a href="#">Delivery Info</a></li>
              <li><a href="#">Return Policy</a></li>
              <li><a href="#">Contact Us</a></li>
              <li><a href="#">Terms of Service</a></li>
              <li><a href="#">Privacy Policy</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© 2024 HarvestDirect. Made with ❤️ for India's farmers.</span>
          <span>🔒 Secure Payments · 🚚 Fast Delivery · 🌱 Farm Fresh</span>
        </div>
      </div>
    </footer>`;
}

// ─── INIT ───
document.addEventListener('DOMContentLoaded', () => {
  renderNavUser();
  renderFooter();
  Cart.updateUI();
  setupMobileMenu();
});
