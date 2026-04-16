const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Order = require('../models/Order');
const { isLoggedIn, isFarmer } = require('../middleware/auth');

// Farmer dashboard
router.get('/dashboard', isLoggedIn, isFarmer, async (req, res) => {
  const products = await Product.find({ farmer: req.session.userId });
  const orders = await Order.find({ 'orderItems.farmer': req.session.userId }).sort({ createdAt: -1 }).limit(10);
  const totalRevenue = orders.reduce((sum, o) => sum + (o.orderStatus !== 'cancelled' ? o.totalPrice : 0), 0);
  res.render('farmer/dashboard', { title: 'Farmer Dashboard', products, orders, totalRevenue });
});

// GET add product
router.get('/products/new', isLoggedIn, isFarmer, async (req, res) => {
  const User = require('../models/User');
  const farmer = await User.findById(req.session.userId);
  res.render('farmer/product-form', { title: 'Add Product', product: null, farmer });
});

// POST add product
router.post('/products', isLoggedIn, isFarmer, async (req, res) => {
  try {
    const User = require('../models/User');
    const farmer = await User.findById(req.session.userId);
    const { name, description, price, originalPrice, category, unit, stock, isOrganic, isFeatured, nutritionInfo, tags, imageUrl } = req.body;
    const images = imageUrl ? [imageUrl] : ['https://images.unsplash.com/photo-1518977676405-7e74c9c4f05b?w=400'];
    const product = await Product.create({
      name, description, price, originalPrice, category, unit, stock: parseInt(stock),
      images, farmer: req.session.userId, farmName: farmer.farmName, farmLocation: farmer.farmLocation,
      isOrganic: isOrganic === 'on', isFeatured: isFeatured === 'on', nutritionInfo,
      tags: tags ? tags.split(',').map(t => t.trim()) : []
    });
    req.flash('success', 'Product added!');
    res.redirect('/farmer/dashboard');
  } catch (err) {
    req.flash('error', 'Failed: ' + err.message);
    res.redirect('/farmer/products/new');
  }
});

// GET edit product
router.get('/products/:id/edit', isLoggedIn, isFarmer, async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, farmer: req.session.userId });
  if (!product) { req.flash('error', 'Not found'); return res.redirect('/farmer/dashboard'); }
  res.render('farmer/product-form', { title: 'Edit Product', product });
});

// POST update product
router.post('/products/:id/update', isLoggedIn, isFarmer, async (req, res) => {
  try {
    const { name, description, price, originalPrice, category, unit, stock, isOrganic, isFeatured, nutritionInfo, tags, imageUrl, isAvailable } = req.body;
    const update = { name, description, price, originalPrice, category, unit, stock: parseInt(stock), isOrganic: isOrganic === 'on', isFeatured: isFeatured === 'on', nutritionInfo, isAvailable: isAvailable === 'on', tags: tags ? tags.split(',').map(t => t.trim()) : [] };
    if (imageUrl) update.images = [imageUrl];
    await Product.findOneAndUpdate({ _id: req.params.id, farmer: req.session.userId }, update);
    req.flash('success', 'Product updated!');
    res.redirect('/farmer/dashboard');
  } catch (err) {
    req.flash('error', 'Update failed');
    res.redirect('/farmer/dashboard');
  }
});

// POST delete product
router.post('/products/:id/delete', isLoggedIn, isFarmer, async (req, res) => {
  await Product.findOneAndDelete({ _id: req.params.id, farmer: req.session.userId });
  req.flash('success', 'Product deleted');
  res.redirect('/farmer/dashboard');
});

module.exports = router;
