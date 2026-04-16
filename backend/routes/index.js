const express = require('express');
const router = express.Router();
const Product = require('../models/Product');

router.get('/', async (req, res) => {
  const featured = await Product.find({ isFeatured: true, isAvailable: true }).limit(8).populate('farmer', 'name farmName');
  const categories = [
    { name: 'vegetables', label: 'Vegetables', emoji: '🥬', color: '#4CAF50' },
    { name: 'fruits', label: 'Fruits', emoji: '🍎', color: '#FF5722' },
    { name: 'grains', label: 'Grains', emoji: '🌾', color: '#FF9800' },
    { name: 'dairy', label: 'Dairy', emoji: '🥛', color: '#2196F3' },
    { name: 'herbs', label: 'Herbs', emoji: '🌿', color: '#00BCD4' },
    { name: 'organic', label: 'Organic', emoji: '🌱', color: '#8BC34A' }
  ];
  const freshProducts = await Product.find({ isAvailable: true }).sort({ createdAt: -1 }).limit(8).populate('farmer', 'name farmName');
  res.render('home', { title: 'HarvestDirect - Farm to Table', featured, categories, freshProducts });
});

router.get('/about', (req, res) => res.render('about', { title: 'About HarvestDirect' }));
router.get('/contact', (req, res) => res.render('contact', { title: 'Contact Us' }));

module.exports = router;
