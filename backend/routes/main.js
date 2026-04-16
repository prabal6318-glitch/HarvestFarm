const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');

// Home
router.get('/', async (req, res) => {
  try {
    const featured = await Product.find({ isActive: true, isFeatured: true }).limit(8);
    const fresh = await Product.find({ isActive: true }).sort({ createdAt: -1 }).limit(8);
    const organic = await Product.find({ isActive: true, isOrganic: true }).limit(6);

    const categories = [
      { name: 'Vegetables', slug: 'vegetables', emoji: '🥦', color: '#2d6a4f' },
      { name: 'Fruits', slug: 'fruits', emoji: '🍎', color: '#e63946' },
      { name: 'Dairy', slug: 'dairy', emoji: '🥛', color: '#f4a261' },
      { name: 'Grains', slug: 'grains', emoji: '🌾', color: '#dda15e' },
      { name: 'Herbs', slug: 'herbs', emoji: '🌿', color: '#40916c' },
      { name: 'Honey & Oils', slug: 'honey', emoji: '🍯', color: '#e9c46a' },
      { name: 'Pulses', slug: 'pulses', emoji: '🫘', color: '#bc6c25' },
      { name: 'Spices', slug: 'spices', emoji: '🌶️', color: '#c1121f' }
    ];

    res.render('pages/home', {
      title: 'HarvestDirect - Fresh from Farm to Your Table',
      featured, fresh, organic, categories
    });
  } catch (err) {
    res.render('pages/home', {
      title: 'HarvestDirect', featured: [], fresh: [], organic: [],
      categories: []
    });
  }
});

// About
router.get('/about', (req, res) => {
  res.render('pages/about', { title: 'About Us - HarvestDirect' });
});

// Contact
router.get('/contact', (req, res) => {
  res.render('pages/contact', { title: 'Contact Us - HarvestDirect' });
});

router.post('/contact', (req, res) => {
  req.session.flash = { type: 'success', msg: 'Thank you! We will get back to you soon.' };
  res.redirect('/contact');
});

// Dashboard (customer)
router.get('/dashboard', async (req, res) => {
  if (!req.session.user) return res.redirect('/auth/login');
  try {
    const orders = await Order.find({ user: req.session.user._id }).sort({ createdAt: -1 }).limit(5);
    res.render('pages/dashboard', { title: 'My Dashboard', orders });
  } catch {
    res.render('pages/dashboard', { title: 'My Dashboard', orders: [] });
  }
});

// Profile update
router.post('/profile/update', async (req, res) => {
  if (!req.session.user) return res.redirect('/auth/login');
  try {
    const { name, phone, street, city, state, pincode } = req.body;
    const user = await User.findByIdAndUpdate(req.session.user._id, {
      name, phone,
      address: { street, city, state, pincode }
    }, { new: true });
    req.session.user = { ...req.session.user, name: user.name };
    req.session.flash = { type: 'success', msg: 'Profile updated successfully!' };
    res.redirect('/dashboard');
  } catch {
    res.redirect('/dashboard');
  }
});

module.exports = router;
