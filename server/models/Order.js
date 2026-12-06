const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    buyerAppwriteId: { type: String, required: true, trim: true },
    sellerAppwriteId: { type: String, required: true, trim: true },
    agreedPrice: { type: Number, required: true, min: 0 },
    chatRoomId: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['completed', 'cancelled'],
      default: 'completed',
    },
  },
  { timestamps: true }
);

// Mitigation 5: Enforce at most one active completed order per product at DB level
orderSchema.index(
  { product: 1 },
  { unique: true, partialFilterExpression: { status: 'completed' } }
);
orderSchema.index({ buyerAppwriteId: 1, createdAt: -1 });
orderSchema.index({ sellerAppwriteId: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
