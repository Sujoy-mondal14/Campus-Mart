const mongoose = require('mongoose');

const photoSchema = new mongoose.Schema(
  {
    secure_url: { type: String, required: true, trim: true },
    public_id: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sellerAppwriteId: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    category: {
      type: String,
      required: true,
      enum: ['Electronics', 'Books', 'Cycle & Mobility', 'Hostel Essentials', 'Stationery', 'Fashion', 'Other'],
    },
    condition: {
      type: String,
      required: true,
      enum: ['New', 'Like New', 'Good', 'Fair'],
    },
    sellingPrice: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['available', 'reserved', 'sold'],
      default: 'available',
    },
    photos: {
      type: [photoSchema],
      validate: [(v) => v.length >= 1 && v.length <= 10, 'Provide 1 to 10 photos'],
    },
  },
  { timestamps: true }
);

productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, category: 1, sellingPrice: 1, createdAt: -1 });
productSchema.index({ sellerAppwriteId: 1, createdAt: -1 });
productSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
