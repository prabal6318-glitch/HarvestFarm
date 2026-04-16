const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: String,
  userImage: String,
  rating: { type: Number, min: 1, max: 5 },
  comment: String,
  createdAt: { type: Date, default: Date.now }
});

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  originalPrice: { type: Number },
  unit: { type: String, default: 'kg', enum: ['kg', 'g', 'piece', 'dozen', 'litre', 'bunch', 'box', 'pack', 'bottle', 'jar', 'set'] },
  category: { type: String, required: true, enum: ['vegetables', 'fruits', 'dairy', 'grains', 'herbs', 'organic', 'seasonal', 'spices', 'honey', 'pulses', 'dryfruits', 'flowers', 'eggs', 'oilseeds'] },
  stock: { type: Number, default: 0 },
  images: [String],
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  farmerName: String,
  farmerLocation: String,
  harvestDate: Date,
  expiryDate: Date,
  isOrganic: { type: Boolean, default: false },
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  ratings: { average: { type: Number, default: 0 }, count: { type: Number, default: 0 } },
  reviews: [reviewSchema],
  tags: [String],
  nutritionInfo: String,
  storageInfo: String,
  deliveryDays: { type: Number, default: 2 },
  soldCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

productSchema.index({ name: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Product', productSchema);
