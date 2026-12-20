import { Router } from 'express'
import Category from '../models/Category.js'
import Product from '../models/Product.js'
import { authenticate, requireAdmin } from '../middleware/auth.js'
import { asyncRoute } from '../utils/http.js'

const router = Router()
const makeSlug = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

router.get('/', asyncRoute(async (_req, res) => {
  const categories = await Category.find({ active: true }).sort({ sortOrder: 1, name: 1 }).lean()
  res.json({ categories })
}))

router.post('/', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const category = await Category.create({ ...req.body, slug: req.body.slug || makeSlug(req.body.name) })
  res.status(201).json({ category })
}))

router.put('/:id', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const updates = { ...req.body }
  if (updates.name && !updates.slug) updates.slug = makeSlug(updates.name)
  const category = await Category.findById(req.params.id)
  if (!category) return res.status(404).json({ message: 'Category not found.' })
  const previousName = category.name
  Object.assign(category, updates)
  await category.save()
  if (previousName !== category.name) {
    await Product.updateMany(
      { $or: [{ categoryId: category._id }, { category: previousName }] },
      { category: category.name, categoryId: category._id },
    )
  }
  res.json({ category })
}))

router.delete('/:id', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const category = await Category.findById(req.params.id)
  if (!category) return res.status(404).json({ message: 'Category not found.' })
  const products = await Product.countDocuments({ active: true, $or: [{ categoryId: category._id }, { category: category.name }] })
  if (products) return res.status(409).json({ message: 'Move or remove this category’s dishes before deleting it.' })
  category.active = false
  await category.save()
  res.json({ message: 'Category removed.' })
}))

export default router
