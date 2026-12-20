import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  image: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  size: { type: String, trim: true, default: '' },
  quantity: { type: Number, required: true, min: 1, max: 50 },
}, { _id: true })

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  customer: {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    instructions: { type: String, trim: true, maxlength: 500, default: '' },
  },
  items: { type: [orderItemSchema], validate: [(items) => items.length > 0, 'Order must include at least one product'] },
  subtotal: { type: Number, required: true, min: 0 },
  deliveryFee: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0, min: 0 },
  couponCode: { type: String, uppercase: true, default: '' },
  total: { type: Number, required: true, min: 0 },
  paymentMethod: { type: String, enum: ['cash_on_delivery', 'card'], default: 'cash_on_delivery' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
  paymentStatusUpdatedAt: { type: Date, default: null },
  paymentProviderTracker: { type: String, select: false, default: '' },
  paymentReturnTokenHash: { type: String, select: false, default: '' },
  paymentReturnTokenExpiresAt: { type: Date, select: false, default: null },
  trackingTokenHash: { type: String, select: false, default: '' },
  trackingTokenExpiresAt: { type: Date, select: false, default: null },
  assignedRider: { type: String, trim: true, maxlength: 100, default: '' },
  estimatedPreparationMinutes: { type: Number, min: 1, default: 25 },
  estimatedDeliveryAt: { type: Date, default: null },
  status: { type: String, enum: ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'rider_assigned', 'out_for_delivery', 'delivered', 'cancelled'], default: 'pending', index: true },
  statusHistory: [{ status: String, changedAt: { type: Date, default: Date.now } }],
}, { timestamps: true })

export default mongoose.model('Order', orderSchema)
