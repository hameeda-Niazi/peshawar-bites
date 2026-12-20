import mongoose from 'mongoose'

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  discountPercent: { type: Number, required: true, min: 1, max: 100 },
  minimumSubtotal: { type: Number, default: 0, min: 0 },
  active: { type: Boolean, default: true },
  startsAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null },
  maxUses: { type: Number, default: null },
  uses: { type: Number, default: 0 },
}, { timestamps: true })

export default mongoose.model('Coupon', couponSchema)
