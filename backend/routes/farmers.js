const express = require('express');
const router = express.Router();
const Farmer = require('../models/Farmer');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { protect, farmerOnly } = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const farmers = await Farmer.find({ isVerified: true }).populate('user', 'name email');
    res.json({ success: true, farmers });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/profile', protect, farmerOnly, async (req, res) => {
  try {
    const farmer = await Farmer.findOne({ user: req.user._id }).populate('user', 'name email phone');
    res.json({ success: true, farmer });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/stats', protect, farmerOnly, async (req, res) => {
  try {
    const products = await Product.find({ farmer: req.user._id });
    const orders = await Order.find({ 'items.farmerId': req.user._id });
    const totalRevenue = orders.reduce((sum, o) => {
      const farmerItems = o.items.filter(i => i.farmerId && i.farmerId.toString() === req.user._id.toString());
      return sum + farmerItems.reduce((s, i) => s + i.price * i.quantity, 0);
    }, 0);
    res.json({ success: true, stats: { totalProducts: products.length, totalOrders: orders.length, totalRevenue, activeProducts: products.filter(p => p.isActive).length } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/profile', protect, farmerOnly, async (req, res) => {
  try {
    const farmer = await Farmer.findOneAndUpdate({ user: req.user._id }, req.body, { new: true, upsert: true });
    res.json({ success: true, farmer });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
