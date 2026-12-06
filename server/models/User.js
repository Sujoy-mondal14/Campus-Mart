const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    appwriteUserId: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true },
    contactNumber: { type: String, required: true, trim: true },
    rollNumber: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      match: [/^\d{4}(UG|PG)\d{4}$/, 'Invalid roll number format (e.g. 2025UG1007)'],
    },
    isPhoneVerified: { type: Boolean, default: false },
    ratingSummary: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0, min: 0 },
    },
  },
  { timestamps: true }
);

userSchema.index({ appwriteUserId: 1 }, { unique: true });
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ contactNumber: 1 }, { unique: true });
userSchema.index({ rollNumber: 1 }, { unique: true });

module.exports = mongoose.model('User', userSchema);
