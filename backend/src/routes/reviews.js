import { Router } from 'express'
import Review from '../models/Review.js'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import { authenticate, requireAdmin } from '../middleware/auth.js'
import { asyncRoute } from '../utils/http.js'

const router = Router()

async function updateProductRating(productId) {
  const summary = await Review.aggregate([
    { $match: { product: productId, approved: true } },
    { $group: { _id: null, rating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ])
  await Product.findByIdAndUpdate(productId, {
    rating: summary[0]?.rating || 0,
    reviews: summary[0]?.count || 0,
  })
}

router.get('/', asyncRoute(async (req, res) => {
  const filter = { approved: true }
  if (req.query.product) filter.product = req.query.product
  const reviews = await Review.find(filter).populate('user', 'name').sort({ createdAt: -1 }).limit(50).lean()
  res.json({ reviews })
}))

router.post('/', authenticate, asyncRoute(async (req, res) => {
  const { product, order, rating, comment } = req.body
  const purchased = await Order.exists({ _id: order, user: req.user.id, status: 'delivered', 'items.product': product })
  if (!purchased) return res.status(403).json({ message: 'A review can only be left for a dish in a delivered order.' })
  const review = await Review.create({ user: req.user.id, product, order, rating, comment })
  res.status(201).json({ review })
}))

router.get('/manage', authenticate, requireAdmin, asyncRoute(async (_req, res) => {
  const reviews = await Review.find().populate('user', 'name email').populate('product', 'name').sort({ createdAt: -1 }).lean()
  res.json({ reviews })
}))

router.patch('/:id', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  if (typeof req.body.approved !== 'boolean') return res.status(400).json({ message: 'An approval state is required.' })
  const review = await Review.findByIdAndUpdate(req.params.id, { approved: req.body.approved }, { new: true })
  if (!review) return res.status(404).json({ message: 'Review not found.' })
  await updateProductRating(review.product)
  res.json({ review })
}))

router.delete('/:id', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id)
  if (!review) return res.status(404).json({ message: 'Review not found.' })
  await updateProductRating(review.product)
  res.json({ message: 'Review removed.' })
}))

export default router
