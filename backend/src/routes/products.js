import { Router } from 'express'
import mongoose from 'mongoose'
import Product from '../models/Product.js'
import Category from '../models/Category.js'
import { authenticate, requireAdmin } from '../middleware/auth.js'
import { asyncRoute, escapeRegex } from '../utils/http.js'

const router = Router()
const makeSlug = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

router.get('/', asyncRoute(async (req, res) => {
  const { q, category, minPrice, maxPrice, vegetarian, available, popular, rating, spicy, offer, sort = 'popular' } = req.query
  const filter = { active: true }
  if (q) {
    const term = new RegExp(escapeRegex(String(q).trim()), 'i')
    filter.$or = [{ name: term }, { description: term }, { ingredients: term }, { category: term }]
  }
  if (category && category !== 'All dishes') filter.category = category
  if (minPrice !== undefined && minPrice !== '') filter.price = { ...filter.price, $gte: Number(minPrice) }
  if (maxPrice !== undefined && maxPrice !== '') filter.price = { ...filter.price, $lte: Number(maxPrice) }
  if (vegetarian !== undefined) filter.vegetarian = vegetarian === 'true'
  if (available !== undefined) filter.available = available === 'true'
  if (popular === 'true') filter.popularity = { $gte: 80 }
  if (rating !== undefined) filter.rating = { $gte: Number(rating) }
  if (spicy !== undefined) filter.spicyLevel = Number(spicy)
  if (offer === 'true') filter.$and = [{ $or: [{ oldPrice: { $gt: 0 } }, { offer: { $exists: true, $ne: null } }] }]

  const sortMap = {
    popular: { popularity: -1, createdAt: -1 },
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
    newest: { createdAt: -1 },
    rating: { rating: -1, reviews: -1 },
  }
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 60))
  const [products, total] = await Promise.all([
    Product.find(filter).sort(sortMap[sort] || sortMap.popular).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter),
  ])
  res.json({ products, total, page, pages: Math.ceil(total / limit) })
}))

router.get('/:id', asyncRoute(async (req, res) => {
  const lookup = mongoose.isValidObjectId(req.params.id) ? { $or: [{ _id: req.params.id }, { slug: req.params.id }] } : { slug: req.params.id }
  const product = await Product.findOne({ ...lookup, active: true }).lean()
  if (!product) return res.status(404).json({ message: 'This dish could not be found.' })
  res.json({ product })
}))

router.post('/', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const category = await Category.findOne({ name: req.body.category, active: true })
  const product = await Product.create({
    ...req.body,
    slug: req.body.slug || makeSlug(req.body.name),
    categoryId: category?._id || req.body.categoryId || null,
  })
  res.status(201).json({ product })
}))

router.put('/:id', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const updates = { ...req.body }
  if (updates.name && !updates.slug) updates.slug = makeSlug(updates.name)
  if (updates.category) {
    const category = await Category.findOne({ name: updates.category, active: true })
    updates.categoryId = category?._id || null
  }
  const product = await Product.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
  if (!product) return res.status(404).json({ message: 'This dish could not be found.' })
  res.json({ product })
}))

router.delete('/:id', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, { active: false }, { new: true })
  if (!product) return res.status(404).json({ message: 'This dish could not be found.' })
  res.json({ message: 'Dish removed from the menu.' })
}))

export default router
