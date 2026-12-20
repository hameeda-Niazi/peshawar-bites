import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import mongoose from 'mongoose'
import authRoutes from './routes/auth.js'
import productRoutes from './routes/products.js'
import categoryRoutes from './routes/categories.js'
import orderRoutes from './routes/orders.js'
import contactRoutes from './routes/contact.js'
import reviewRoutes from './routes/reviews.js'
import couponRoutes from './routes/coupons.js'
import adminRoutes from './routes/admin.js'
import newsletterRoutes from './routes/newsletter.js'
import { errorHandler, notFound } from './middleware/errors.js'

const app = express()
const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
const developmentOrigins = process.env.NODE_ENV === 'production'
  ? []
  : ['http://localhost:5173', 'http://127.0.0.1:5173']
const allowedOrigins = new Set([...developmentOrigins, ...configuredOrigins])

app.disable('x-powered-by')
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true)
    callback(new Error('This origin is not allowed by the API CORS policy.'))
  },
  credentials: true,
}))
app.use('/api/orders/payment/webhook', express.raw({ type: 'application/json', limit: '256kb' }))
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())
app.get('/api/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1
  res.status(connected ? 200 : 503).json({ status: connected ? 'ok' : 'unavailable', database: connected ? 'connected' : 'disconnected' })
})
app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/contact', contactRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/coupons', couponRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/newsletter', newsletterRoutes)
app.use(notFound)
app.use(errorHandler)

export default app
