import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phone: { type: String, trim: true, maxlength: 30, default: '' },
  password: { type: String, required: true, select: false, minlength: 8 },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  active: { type: Boolean, default: true },
}, { timestamps: true })

userSchema.set('toJSON', {
  transform(_doc, value) {
    delete value.password
    delete value.__v
    return value
  },
})

export default mongoose.model('User', userSchema)
