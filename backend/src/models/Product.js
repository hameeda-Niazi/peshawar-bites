import mongoose from 'mongoose'

const productSizeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 30 },
  price: { type: Number, required: true, min: 0 },
}, { _id: false })

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120, index: 'text' },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, required: true, trim: true, maxlength: 500 },
  ingredients: { type: String, trim: true, maxlength: 500, default: '' },
  category: { type: String, required: true, trim: true, index: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  image: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  oldPrice: { type: Number, min: 0, default: null },
  sizes: { type: [productSizeSchema], default: [] },
  rating: { type: Number, min: 0, max: 5, default: 0 },
  reviews: { type: Number, min: 0, default: 0 },
  vegetarian: { type: Boolean, default: false },
  spicyLevel: { type: Number, min: 0, max: 3, default: 0 },
  available: { type: Boolean, default: true, index: true },
  popularity: { type: Number, min: 0, default: 0, index: true },
  featured: { type: Boolean, default: false },
  badge: { type: String, trim: true, maxlength: 40, default: '' },
  active: { type: Boolean, default: true, index: true },
}, { timestamps: true })

productSchema.index({ name: 'text', description: 'text', ingredients: 'text' })
productSchema.index({ category: 1, price: 1, rating: -1 })

export default mongoose.model('Product', productSchema)
