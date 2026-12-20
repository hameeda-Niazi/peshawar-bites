import dotenv from 'dotenv'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { fileURLToPath } from 'node:url'
import { connectDatabase } from '../config/db.js'
import User from '../models/User.js'

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) })

async function seedAdmin() {
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD || ''
  if (!email.includes('@')) throw new Error('Set a valid ADMIN_EMAIL before seeding the administrator account.')
  if (password.length < 12) throw new Error('Set an ADMIN_PASSWORD of at least 12 characters before seeding the administrator account.')

  await connectDatabase()
  const passwordHash = await bcrypt.hash(password, 12)
  await User.findOneAndUpdate(
    { email },
    {
      $set: {
        name: process.env.ADMIN_NAME?.trim() || 'Restaurant Admin',
        email,
        password: passwordHash,
        role: 'admin',
        active: true,
      },
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true },
  )

  console.log('Configured administrator account is ready. No customer accounts, orders, or other collections were modified.')
}

seedAdmin()
  .catch((error) => {
    console.error('Administrator seeding failed:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {})
  })
