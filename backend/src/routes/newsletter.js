import { Router } from 'express'
import Subscriber from '../models/Subscriber.js'
import { asyncRoute } from '../utils/http.js'

const router = Router()

router.post('/', asyncRoute(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' })
  await Subscriber.findOneAndUpdate({ email }, { email, active: true }, { upsert: true, new: true, setDefaultsOnInsert: true })
  res.status(201).json({ message: 'You are subscribed to Peshawar Food House updates.' })
}))

export default router
