import { Router } from 'express'
import Coupon from '../models/Coupon.js'
import { authenticate, requireAdmin } from '../middleware/auth.js'
import { asyncRoute } from '../utils/http.js'

const router = Router()

router.post('/validate', asyncRoute(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase()
  const subtotal = Number(req.body.subtotal)
  if (!code || !Number.isFinite(subtotal) || subtotal < 0) return res.status(400).json({ message: 'Enter a valid coupon and order subtotal.' })
  const now = new Date()
  const coupon = await Coupon.findOne({
    code, active: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ expiresAt: null }, { expiresAt: { $gte: now } }] },
      { $or: [{ maxUses: null }, { $expr: { $lt: ['$uses', '$maxUses'] } }] },
    ],
  })
  if (!coupon) return res.status(404).json({ message: 'That coupon is not valid right now.' })
  if (subtotal < coupon.minimumSubtotal) return res.status(400).json({ message: `This coupon needs an order of at least PKR ${coupon.minimumSubtotal.toLocaleString('en-PK')}.` })
  res.json({ coupon: { code: coupon.code, discountPercent: coupon.discountPercent } })
}))

router.get('/', authenticate, requireAdmin, asyncRoute(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean()
  res.json({ coupons })
}))

router.post('/', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const coupon = await Coupon.create({ ...req.body, code: String(req.body.code || '').trim().toUpperCase() })
  res.status(201).json({ coupon })
}))

router.put('/:id', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
  if (!coupon) return res.status(404).json({ message: 'Coupon not found.' })
  res.json({ coupon })
}))

router.delete('/:id', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id)
  if (!coupon) return res.status(404).json({ message: 'Coupon not found.' })
  res.json({ message: 'Coupon deleted.' })
}))

export default router
