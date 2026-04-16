const mongoose = require('mongoose');

const farmerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  farmName: { type: String, required: true },
  farmLocation: { type: String, required: true },
  farmSize: String,
  farmType: { type: String, enum: ['organic', 'conventional', 'mixed'], default: 'mixed' },
  description: String,
  certifications: [String],
  profileImage: String,
  coverImage: String,
  totalSales: { type: Number, default: 0 },
  rating: { type: Number, default: 0 },
  isVerified: { type: Boolean, default: false },
  joinedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Farmer', farmerSchema);
