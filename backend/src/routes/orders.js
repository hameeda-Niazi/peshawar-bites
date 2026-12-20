import { randomBytes } from 'node:crypto'
import { Router } from 'express'
import mongoose from 'mongoose'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import Coupon from '../models/Coupon.js'
import { authenticate, optionalAuthenticate } from '../middleware/auth.js'
import { asyncRoute } from '../utils/http.js'
import {
  createSafepayCheckout,
  getSafepayPaymentOutcome,
  hashAccessToken,
  isSafepayConfigured,
  verifySafepaySignature,
} from '../services/safepay.js'

const router = Router()
const makeOrderNumber = () => `PFH-${new Date().toISOString().slice(2, 10).replaceAll('-', '')}-${Math.floor(100000 + Math.random() * 900000)}`
const safeOrder = (order) => {
  const result = order.toObject()
  delete result.paymentProviderTracker
  delete result.paymentReturnTokenHash
  delete result.paymentReturnTokenExpiresAt
  delete result.trackingTokenHash
  delete result.trackingTokenExpiresAt
  return result
}

async function updatePaymentFromSafepay(order) {
  const outcome = await getSafepayPaymentOutcome(order.paymentProviderTracker)
  if (outcome === 'pending' || order.paymentStatus !== 'pending') return order

  order.paymentStatus = outcome
  order.paymentStatusUpdatedAt = new Date()
  if (outcome === 'failed' && order.status !== 'cancelled') {
    order.status = 'cancelled'
    order.statusHistory.push({ status: 'cancelled' })
  }
  await order.save()
  return order
}

router.get('/payment-options', (_req, res) => {
  res.json({ cashOnDelivery: true, card: isSafepayConfigured() })
})

router.post('/', optionalAuthenticate, asyncRoute(async (req, res) => {
  const { customer, items, paymentMethod = 'cash_on_delivery', couponCode } = req.body
  if (!customer?.name || !customer?.phone || !customer?.email || !customer?.address || !customer?.city) {
    return res.status(400).json({ message: 'Name, phone, email, delivery address and city are required.' })
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) return res.status(400).json({ message: 'Add between 1 and 30 dishes to your order.' })
  if (!['cash_on_delivery', 'card'].includes(paymentMethod)) return res.status(400).json({ message: 'Choose a supported payment method.' })
  if (paymentMethod === 'card' && !isSafepayConfigured()) {
    return res.status(503).json({ message: 'Secure card checkout is unavailable until Safepay merchant credentials and webhook settings are configured. Choose cash on delivery.' })
  }

  const ids = items.map((item) => String(item?.product || ''))
  const uniqueIds = [...new Set(ids)]
  const objectIds = uniqueIds.filter((id) => mongoose.isValidObjectId(id))
  const products = await Product.find({
    active: true,
    $and: [
      { $or: [{ _id: { $in: objectIds } }, { slug: { $in: uniqueIds } }] },
      { $or: [{ available: true }, { available: { $exists: false } }] },
    ],
  }).lean()
  const productById = new Map(products.flatMap((product) => [[String(product._id), product], [product.slug, product]]))
  const groupedItems = new Map()
  for (const item of items) {
    if (!item || typeof item !== 'object') return res.status(400).json({ message: 'Each order item must be a valid dish.' })
    const dish = productById.get(String(item.product))
    if (!dish) return res.status(409).json({ message: 'A dish in your bag is no longer available. Please review your order.' })
    const qty = Number(item.quantity)
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) throw Object.assign(new Error('Each dish quantity must be between 1 and 50.'), { status: 400 })
    const size = String(item.size || '').trim()
    const sizeOption = dish.sizes?.find((option) => option.name === size)
    if (dish.sizes?.length && !sizeOption) {
      return res.status(400).json({ message: `Choose an available size for ${dish.name}.` })
    }
    if (!dish.sizes?.length && size) {
      return res.status(400).json({ message: `${dish.name} does not have size options.` })
    }
    const key = `${String(dish._id)}::${size}`
    const existing = groupedItems.get(key)
    const quantity = (existing?.quantity || 0) + qty
    if (quantity > 50) throw Object.assign(new Error('A dish quantity cannot exceed 50.'), { status: 400 })
    groupedItems.set(key, existing
      ? { ...existing, quantity }
      : { product: dish._id, name: dish.name, image: dish.image, price: sizeOption?.price ?? dish.price, size, quantity })
  }

  const lineItems = [...groupedItems.values()]
  const subtotal = lineItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const deliveryFee = subtotal === 0 || subtotal >= 3000 ? 0 : 250
  let discount = 0
  let coupon = null
  if (couponCode) {
    coupon = await Coupon.findOne({ code: String(couponCode).trim().toUpperCase(), active: true })
    const now = new Date()
    if (!coupon || (coupon.startsAt && coupon.startsAt > now) || (coupon.expiresAt && coupon.expiresAt < now) || (coupon.maxUses !== null && coupon.uses >= coupon.maxUses)) {
      return res.status(400).json({ message: 'That coupon is no longer valid. Remove it and try again.' })
    }
    if (subtotal < coupon.minimumSubtotal) return res.status(400).json({ message: `This coupon needs an order of at least PKR ${coupon.minimumSubtotal.toLocaleString('en-PK')}.` })
    discount = Math.round(subtotal * coupon.discountPercent / 100)
  }

  const returnToken = paymentMethod === 'card' ? randomBytes(32).toString('hex') : ''
  const trackingToken = paymentMethod === 'cash_on_delivery' && !req.user ? randomBytes(32).toString('hex') : ''
  const order = await Order.create({
    orderNumber: makeOrderNumber(),
    user: req.user?._id || null,
    customer,
    items: lineItems,
    subtotal,
    deliveryFee,
    discount,
    couponCode: coupon?.code || '',
    total: Math.max(0, subtotal + deliveryFee - discount),
    paymentMethod,
    estimatedPreparationMinutes: 25,
    estimatedDeliveryAt: new Date(Date.now() + 60 * 60 * 1000),
    paymentReturnTokenHash: returnToken ? hashAccessToken(returnToken) : '',
    paymentReturnTokenExpiresAt: returnToken ? new Date(Date.now() + 24 * 60 * 60 * 1000) : null,
    trackingTokenHash: trackingToken ? hashAccessToken(trackingToken) : '',
    trackingTokenExpiresAt: trackingToken ? new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) : null,
    statusHistory: [{ status: 'pending' }],
  })

  if (coupon) await Coupon.updateOne({ _id: coupon._id }, { $inc: { uses: 1 } })

  if (paymentMethod === 'card') {
    try {
      const { trackerToken, checkoutUrl } = await createSafepayCheckout({ order })
      order.paymentProviderTracker = trackerToken
      await order.save()
      return res.status(201).json({ order: safeOrder(order), checkoutUrl, paymentReturnToken: returnToken })
    } catch (error) {
      console.error('Safepay checkout setup failed:', error)
      order.paymentStatus = 'failed'
      order.paymentStatusUpdatedAt = new Date()
      order.status = 'cancelled'
      order.statusHistory.push({ status: 'cancelled' })
      await order.save()
      return res.status(502).json({ message: 'Secure card checkout could not be started. You have not been charged; your cart remains available.' })
    }
  }

  res.status(201).json({ order: safeOrder(order), trackingToken: trackingToken || undefined })
}))

router.post('/payment/webhook', asyncRoute(async (req, res) => {
  const signature = req.get('X-SFPY-SIGNATURE')
  if (!Buffer.isBuffer(req.body) || !verifySafepaySignature(req.body, signature, process.env.SAFEPAY_WEBHOOK_SECRET)) {
    return res.status(400).json({ message: 'Invalid Safepay webhook signature.' })
  }

  let event
  try {
    event = JSON.parse(req.body.toString('utf8'))
  } catch {
    return res.status(400).json({ message: 'Invalid Safepay webhook payload.' })
  }
  if (!['payment.succeeded', 'payment.failed'].includes(event.type)) return res.sendStatus(200)

  const eventData = event.data || {}
  const trackerValue = eventData.tracker || eventData.tracker_token || eventData.payment?.tracker
  const trackerToken = typeof trackerValue === 'string' ? trackerValue : trackerValue?.token
  const orderReference = eventData.order_id || eventData.metadata?.order_id
  let order = trackerToken
    ? await Order.findOne({ paymentProviderTracker: trackerToken }).select('+paymentProviderTracker')
    : null
  if (!order && orderReference) {
    const referenceFilter = mongoose.isValidObjectId(String(orderReference))
      ? { _id: orderReference }
      : { orderNumber: String(orderReference) }
    order = await Order.findOne(referenceFilter).select('+paymentProviderTracker')
  }
  if (!order || order.paymentMethod !== 'card' || !order.paymentProviderTracker) {
    console.warn(`Safepay ${event.type} webhook did not match a tracked card order.`)
    return res.sendStatus(200)
  }

  try {
    await updatePaymentFromSafepay(order)
  } catch (error) {
    console.error('Safepay webhook payment verification failed:', error)
    return res.status(503).json({ message: 'Payment verification is temporarily unavailable.' })
  }
  res.sendStatus(200)
}))

router.post('/:id/verify-payment', asyncRoute(async (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token : ''
  if (!token) return res.status(404).json({ message: 'Payment verification details are invalid or expired.' })
  const order = await Order.findOne({
    _id: req.params.id,
    paymentReturnTokenHash: hashAccessToken(token),
    paymentReturnTokenExpiresAt: { $gt: new Date() },
  }).select('+paymentReturnTokenHash +paymentReturnTokenExpiresAt +paymentProviderTracker')
  if (!order || order.paymentMethod !== 'card' || !order.paymentProviderTracker) {
    return res.status(404).json({ message: 'Payment verification details are invalid or expired.' })
  }

  if (order.paymentStatus === 'pending') {
    try {
      await updatePaymentFromSafepay(order)
    } catch (error) {
      console.error('Safepay payment verification failed:', error)
      return res.status(503).json({ message: 'Safepay could not verify this payment right now. Please try again shortly.' })
    }
  }
  res.json({ order: safeOrder(order) })
}))

router.get('/track/:id', asyncRoute(async (req, res) => {
  const token = typeof req.query.token === 'string' ? req.query.token : ''
  if (!token) return res.status(404).json({ message: 'This tracking link is invalid or expired.' })
  const tokenHash = hashAccessToken(token)
  const now = new Date()
  const order = await Order.findOne({
    _id: req.params.id,
    $or: [
      { trackingTokenHash: tokenHash, trackingTokenExpiresAt: { $gt: now } },
      { paymentReturnTokenHash: tokenHash, paymentReturnTokenExpiresAt: { $gt: now } },
    ],
  }).select('+trackingTokenHash +trackingTokenExpiresAt +paymentReturnTokenHash +paymentReturnTokenExpiresAt')
  if (!order) return res.status(404).json({ message: 'This tracking link is invalid or expired.' })
  res.json({ order: safeOrder(order) })
}))

router.get('/my', authenticate, asyncRoute(async (req, res) => {
  const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 }).lean()
  res.json({ orders })
}))

router.get('/:id', authenticate, asyncRoute(async (req, res) => {
  const order = await Order.findById(req.params.id).lean()
  if (!order) return res.status(404).json({ message: 'Order not found.' })
  if (req.user.role !== 'admin' && String(order.user) !== req.user.id) return res.status(403).json({ message: 'You do not have access to this order.' })
  res.json({ order })
}))

router.patch('/:id/cancel', authenticate, asyncRoute(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user.id })
  if (!order) return res.status(404).json({ message: 'Order not found.' })
  if (order.status !== 'pending') return res.status(409).json({ message: 'This order can no longer be cancelled online. Please contact the restaurant.' })
  if (order.paymentMethod === 'card' && order.paymentStatus === 'pending') {
    return res.status(409).json({ message: 'A card payment is still being verified. Check its status before requesting cancellation.' })
  }
  if (order.paymentMethod === 'card' && order.paymentStatus === 'paid') {
    return res.status(409).json({ message: 'A paid card order cannot be cancelled online. Please contact the restaurant for assistance.' })
  }
  order.status = 'cancelled'
  order.statusHistory.push({ status: 'cancelled' })
  await order.save()
  res.json({ order })
}))

export default router
