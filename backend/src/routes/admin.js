import { Router } from 'express'
import Order from '../models/Order.js'
import User from '../models/User.js'
import Product from '../models/Product.js'
import Contact from '../models/Contact.js'
import { authenticate, requireAdmin } from '../middleware/auth.js'
import { asyncRoute } from '../utils/http.js'

const router = Router()
router.use(authenticate, requireAdmin)
const statusTransitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready_for_pickup', 'cancelled'],
  ready_for_pickup: ['rider_assigned', 'cancelled'],
  rider_assigned: ['out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered'],
  delivered: [],
  cancelled: [],
}

router.get('/dashboard', asyncRoute(async (_req, res) => {
  const [orders, customers, products, revenue, monthly, popular, statusOverview, recentOrders] = await Promise.all([
    Order.countDocuments(),
    User.countDocuments({ role: 'customer', active: true }),
    Product.countDocuments({ active: true }),
    Order.aggregate([{ $match: { status: 'delivered' } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.aggregate([
      { $match: { status: 'delivered', createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1) } } },
      { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Order.aggregate([
      { $unwind: '$items' },
      { $group: { _id: '$items.product', name: { $first: '$items.name' }, quantity: { $sum: '$items.quantity' } } },
      { $sort: { quantity: -1 } },
      { $limit: 5 },
    ]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Order.find().sort({ createdAt: -1 }).limit(8).lean(),
  ])
  res.json({ orders, customers, products, revenue: revenue[0]?.total || 0, monthly, popular, statusOverview, recentOrders })
}))

router.get('/orders', asyncRoute(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
  const limit = Math.min(100, Number.parseInt(req.query.limit, 10) || 50)
  const filter = req.query.status ? { status: req.query.status } : {}
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Order.countDocuments(filter),
  ])
  res.json({ orders, total, page })
}))

router.patch('/orders/:id/status', asyncRoute(async (req, res) => {
  const { status } = req.body
  if (!Object.hasOwn(statusTransitions, status)) return res.status(400).json({ message: 'Choose a valid order status.' })
  const order = await Order.findById(req.params.id)
  if (!order) return res.status(404).json({ message: 'Order not found.' })
  if (order.paymentMethod === 'card' && order.paymentStatus !== 'paid') {
    return res.status(409).json({ message: 'Card orders must have a verified payment before the kitchen can process them.' })
  }
  if (status === 'cancelled' && order.paymentMethod === 'card' && order.paymentStatus === 'paid') {
    return res.status(409).json({ message: 'A paid card order cannot be cancelled online because refunds are not automated. Contact the customer and process any refund through Safepay first.' })
  }

  const riderName = typeof req.body.riderName === 'string' ? req.body.riderName.trim() : ''
  if (status === 'rider_assigned' && (riderName.length < 2 || riderName.length > 100)) {
    return res.status(400).json({ message: 'Enter the assigned rider’s name (2–100 characters).' })
  }
  if (status === order.status) {
    if (status !== 'rider_assigned' || riderName === order.assignedRider) return res.json({ order })
    order.assignedRider = riderName
    await order.save()
    return res.json({ order })
  }
  if (!statusTransitions[order.status]?.includes(status)) {
    return res.status(409).json({ message: `An order in ${order.status.replaceAll('_', ' ')} cannot move to ${status.replaceAll('_', ' ')}.` })
  }
  if (status === 'rider_assigned') order.assignedRider = riderName
  order.status = status
  order.statusHistory.push({ status })
  await order.save()
  res.json({ order })
}))

router.get('/customers', asyncRoute(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
  const limit = Math.min(100, Number.parseInt(req.query.limit, 10) || 50)
  const [customers, total] = await Promise.all([
    User.find({ role: 'customer' }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments({ role: 'customer' }),
  ])
  res.json({ customers, total, page })
}))

router.patch('/customers/:id', asyncRoute(async (req, res) => {
  if (typeof req.body.active !== 'boolean') return res.status(400).json({ message: 'An active state is required.' })
  const customer = await User.findOneAndUpdate({ _id: req.params.id, role: 'customer' }, { active: req.body.active }, { new: true }).select('-password')
  if (!customer) return res.status(404).json({ message: 'Customer not found.' })
  res.json({ customer })
}))

router.get('/contacts', asyncRoute(async (req, res) => {
  const messages = await Contact.find().sort({ createdAt: -1 }).limit(Math.min(100, Number.parseInt(req.query.limit, 10) || 50)).lean()
  res.json({ messages })
}))

export default router
