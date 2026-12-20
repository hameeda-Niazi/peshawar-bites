import { Router } from 'express'
import Contact from '../models/Contact.js'
import { authenticate, requireAdmin } from '../middleware/auth.js'
import { asyncRoute } from '../utils/http.js'

const router = Router()

router.post('/', asyncRoute(async (req, res) => {
  const { name, email, phone = '', subject, message } = req.body
  if (!name || !email || !subject || !message) return res.status(400).json({ message: 'Name, email, subject and message are required.' })
  const contact = await Contact.create({ name, email, phone, subject, message })
  res.status(201).json({ message: 'Your message has been received.', contactId: contact.id })
}))

router.get('/', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
  const limit = Math.min(100, Number.parseInt(req.query.limit, 10) || 30)
  const [messages, total] = await Promise.all([
    Contact.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Contact.countDocuments(),
  ])
  res.json({ messages, total, page })
}))

router.patch('/:id', authenticate, requireAdmin, asyncRoute(async (req, res) => {
  if (!['new', 'in_progress', 'resolved'].includes(req.body.status)) return res.status(400).json({ message: 'Choose a valid inquiry status.' })
  const contact = await Contact.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true })
  if (!contact) return res.status(404).json({ message: 'Message not found.' })
  res.json({ contact })
}))

export default router
