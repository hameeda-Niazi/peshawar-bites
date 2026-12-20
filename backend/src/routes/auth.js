import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { authenticate } from '../middleware/auth.js'
import { asyncRoute } from '../utils/http.js'

const router = Router()
const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
})
const presentUser = (user) => ({ id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role })
const issueSession = (res, user) => {
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' })
  res.cookie('pb_token', token, cookieOptions())
  return { token, user: presentUser(user) }
}

router.post('/register', asyncRoute(async (req, res) => {
  const { name, email, phone = '', password } = req.body
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required.' })
  if (String(password).length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters.' })
  const exists = await User.exists({ email: String(email).toLowerCase().trim() })
  if (exists) return res.status(409).json({ message: 'An account with that email already exists.' })
  const user = await User.create({ name, email, phone, password: await bcrypt.hash(password, 12) })
  res.status(201).json(issueSession(res, user))
}))

router.post('/login', asyncRoute(async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' })
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password')
  if (!user || !user.active || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Email or password is incorrect.' })
  res.json(issueSession(res, user))
}))

router.post('/logout', (_req, res) => {
  res.clearCookie('pb_token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' })
  res.json({ message: 'Signed out.' })
})

router.get('/me', authenticate, (req, res) => res.json({ user: presentUser(req.user) }))

router.put('/me', authenticate, asyncRoute(async (req, res) => {
  const { name, email, phone } = req.body
  const updated = await User.findByIdAndUpdate(req.user.id, { name, email, phone }, { new: true, runValidators: true })
  res.json({ user: presentUser(updated) })
}))

router.put('/password', authenticate, asyncRoute(async (req, res) => {
  const { currentPassword, newPassword } = req.body
  if (!currentPassword || !newPassword || String(newPassword).length < 8) return res.status(400).json({ message: 'Enter your current password and a new password of at least 8 characters.' })
  const user = await User.findById(req.user.id).select('+password')
  if (!(await bcrypt.compare(currentPassword, user.password))) return res.status(400).json({ message: 'Current password is incorrect.' })
  user.password = await bcrypt.hash(newPassword, 12)
  await user.save()
  res.json({ message: 'Password updated. Sign in again on your other devices.' })
}))

export default router
