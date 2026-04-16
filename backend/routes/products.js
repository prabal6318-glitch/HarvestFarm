const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Product = require('../models/Product');
const Farmer = require('../models/Farmer');
const { protect, farmerOnly } = require('../middleware/auth');

// Multer for product images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads/products');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => cb(null, `product-${Date.now()}${path.extname(file.originalname)}`)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) cb(null, true); else cb(new Error('Only images allowed'));
}});

router.get('/', async (req, res) => {
  try {
    const { category, search, organic, sort, page = 1, limit = 12, farmer } = req.query;
    let query = { isActive: true };
    if (category && category !== 'all') query.category = category;
    if (organic === 'true') query.isOrganic = true;
    if (farmer) query.farmer = farmer;
    if (search) query.$text = { $search: search };
    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'rating') sortObj = { 'ratings.average': -1 };
    else if (sort === 'popular') sortObj = { soldCount: -1 };
    const skip = (page - 1) * limit;
    const total = await Product.countDocuments(query);
    const products = await Product.find(query).sort(sortObj).skip(skip).limit(Number(limit)).populate('farmer', 'name');
    res.json({ success: true, products, total, pages: Math.ceil(total / limit), currentPage: Number(page) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/featured', async (req, res) => {
  try {
    const products = await Product.find({ isFeatured: true, isActive: true }).limit(8);
    res.json({ success: true, products });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('farmer', 'name email');
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, product });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/', protect, farmerOnly, async (req, res) => {
  try {
    const farmerProfile = await Farmer.findOne({ user: req.user._id });
    const productData = {
      ...req.body,
      farmer: req.user._id,
      farmerName: req.user.name,
      farmerLocation: farmerProfile?.farmLocation || req.body.farmerLocation || 'India'
    };
    const product = await Product.create(productData);
    res.status(201).json({ success: true, product });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// Upload product image
router.post('/:id/image', protect, farmerOnly, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    const imageUrl = `/uploads/products/${req.file.filename}`;
    const product = await Product.findByIdAndUpdate(req.params.id, { $push: { images: imageUrl } }, { new: true });
    res.json({ success: true, product, imageUrl });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.put('/:id', protect, farmerOnly, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    if (product.farmer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    const updated = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, product: updated });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.delete('/:id', protect, farmerOnly, async (req, res) => {
  try {
    await Product.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Product removed' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/:id/review', protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    const existingReview = product.reviews.find(r => r.user?.toString() === req.user._id.toString());
    if (existingReview) return res.status(400).json({ success: false, message: 'You have already reviewed this product' });
    const review = { user: req.user._id, userName: req.user.name, userImage: req.user.profileImage, rating: Number(rating), comment };
    product.reviews.push(review);
    product.ratings.count = product.reviews.length;
    product.ratings.average = product.reviews.reduce((a, r) => a + r.rating, 0) / product.reviews.length;
    await product.save();
    res.json({ success: true, message: 'Review added' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
