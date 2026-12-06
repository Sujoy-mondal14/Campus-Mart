const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    rater: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ratee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    raterAppwriteId: { type: String, required: true, trim: true },
    rateeAppwriteId: { type: String, required: true, trim: true },
    score: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: 'Score must be an integer between 1 and 5' },
    },
    comment: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

ratingSchema.index({ order: 1, rater: 1 }, { unique: true });
ratingSchema.index({ ratee: 1, createdAt: -1 });

module.exports = mongoose.model('Rating', ratingSchema);
