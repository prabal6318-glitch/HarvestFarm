const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, '../frontend/public')));

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/farmers', require('./routes/farmers'));

// Page Routes
const pages = ['/', '/shop', '/product/:id', '/cart', '/checkout', '/login', '/register', '/dashboard', '/admin', '/farmer-dashboard', '/orders', '/wishlist', '/profile'];
const pageFiles = {
  '/': 'index.html', '/shop': 'shop.html', '/product/:id': 'product.html',
  '/cart': 'cart.html', '/checkout': 'checkout.html', '/login': 'login.html',
  '/register': 'register.html', '/dashboard': 'dashboard.html', '/admin': 'admin.html',
  '/farmer-dashboard': 'farmer-dashboard.html', '/orders': 'orders.html',
  '/wishlist': 'wishlist.html', '/profile': 'profile.html'
};

for (const [route, file] of Object.entries(pageFiles)) {
  app.get(route, (req, res) => res.sendFile(path.join(__dirname, '../frontend/pages', file)));
}

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', version: '2.0', timestamp: new Date() }));

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB Connected');
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log(`🌾 HarvestDirect v2.0 running at http://localhost:${PORT}`);
      console.log(`📦 Admin Panel: http://localhost:${PORT}/admin`);
    });
  })
  .catch(err => { console.error('❌ MongoDB Error:', err.message); process.exit(1); });

module.exports = app;
