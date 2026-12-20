import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/db.js'
import User from '../models/User.js'
import Category from '../models/Category.js'
import Product from '../models/Product.js'
import Coupon from '../models/Coupon.js'
import { products as sourceProducts } from '../../../frontend/src/data/products.js'

const menu = sourceProducts.map(({ _id, createdAt, ...product }) => ({
  ...product,
  ingredients: Array.isArray(product.ingredients) ? product.ingredients.join(', ') : product.ingredients,
}))
const legacySeedSlugs = [
  'chicken-wings', 'chicken-nuggets', 'french-fries', 'loaded-fries', 'chicken-strips', 'soup',
  'peshawari-beef-chapli-kabab', 'chicken-chapli-kabab', 'special-chapli-kabab', 'chapli-kabab-platter',
  'chicken-karahi', 'mutton-karahi', 'shinwari-karahi', 'chicken-white-karahi', 'namkeen-karahi', 'special-peshawari-karahi',
  'chicken-tikka', 'malai-boti', 'chicken-seekh-kabab', 'beef-seekh-kabab', 'reshmi-kabab', 'beef-boti', 'bbq-platter',
  'chicken-handi', 'chicken-white-handi', 'chicken-achari-handi', 'mutton-handi', 'special-handi',
  'chicken-biryani', 'beef-pulao', 'kabuli-pulao', 'chicken-pulao', 'mutton-pulao', 'special-rice-platter',
  'zinger-burger', 'chicken-burger', 'beef-burger', 'cheese-burger', 'club-sandwich', 'chicken-shawarma', 'chicken-pizza', 'fajita-pizza',
  'mutton-rosh', 'beef-rosh', 'daal', 'mix-vegetable', 'chana-masala', 'fresh-tandoori-roti',
  'roghni-naan', 'garlic-naan', 'plain-naan', 'tandoori-roti', 'cheese-naan',
  'gulab-jamun', 'kheer', 'gajar-halwa', 'ice-cream', 'brownie',
  'fresh-lime', 'mint-margarita', 'fresh-orange-juice', 'soft-drinks', 'mineral-water', 'green-tea', 'peshawari-qehwa', 'doodh-patti',
]
const legacyCategoryNames = [
  'Chapli Kabab', 'Karahi', 'BBQ', 'Handi', 'Rice & Pulao',
  'Burgers & Fast Food', 'Traditional Food', 'Breads',
]

async function seed() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 12) {
    throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters before seeding.')
  }
  await connectDatabase()
  const categoryNames = [...new Set(menu.map((product) => product.category))]
  const categoryByName = new Map()
  for (const [index, name] of categoryNames.entries()) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const category = await Category.findOneAndUpdate({ slug }, { name, slug, active: true, sortOrder: index }, { upsert: true, new: true, setDefaultsOnInsert: true })
    categoryByName.set(name, category._id)
  }
  for (const dish of menu) {
    await Product.findOneAndUpdate({ slug: dish.slug }, { ...dish, categoryId: categoryByName.get(dish.category), active: true }, { upsert: true, new: true, setDefaultsOnInsert: true })
  }
  const currentSlugs = menu.map((dish) => dish.slug)
  await Product.updateMany({ slug: { $in: legacySeedSlugs, $nin: currentSlugs } }, { active: false })
  await Category.updateMany({ name: { $in: legacyCategoryNames, $nin: categoryNames } }, { active: false })
  const email = process.env.ADMIN_EMAIL.toLowerCase().trim()
  const password = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12)
  await User.findOneAndUpdate(
    { email },
    { name: process.env.ADMIN_NAME || 'Restaurant Admin', email, password, role: 'admin', active: true },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
  )
  await Coupon.findOneAndUpdate(
    { code: 'FIRSTBITE' },
    { code: 'FIRSTBITE', discountPercent: 10, minimumSubtotal: 2000, active: true },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  )
  console.log(`Seeded ${menu.length} dishes, ${categoryNames.length} categories, admin account and FIRSTBITE coupon.`)
  await mongoose.disconnect()
}

seed().catch(async (error) => {
  console.error(error)
  await mongoose.disconnect().catch(() => {})
  process.exitCode = 1
})
