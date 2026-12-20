import crypto from 'node:crypto'
import Safepay from '@sfpy/node-core'

const isAllowedEnvironment = (value) => value === 'sandbox' || value === 'production'

export function isSafepayConfigured(env = process.env) {
  const clientUrl = env.CLIENT_URL?.split(',')[0]?.trim()
  let validClientUrl = false
  try {
    const parsedUrl = clientUrl ? new URL(clientUrl) : null
    validClientUrl = Boolean(
      parsedUrl
        && ['http:', 'https:'].includes(parsedUrl.protocol)
        && (env.NODE_ENV !== 'production' || parsedUrl.protocol === 'https:'),
    )
  } catch {
    validClientUrl = false
  }

  return Boolean(
    env.SAFEPAY_SECRET_KEY
      && env.SAFEPAY_MERCHANT_API_KEY
      && env.SAFEPAY_WEBHOOK_SECRET
      && isAllowedEnvironment(env.SAFEPAY_ENVIRONMENT)
      && validClientUrl,
  )
}

function getClient(env = process.env) {
  if (!isSafepayConfigured(env)) {
    throw new Error('Safepay is not configured. Add the required merchant keys, webhook secret, environment, and CLIENT_URL.')
  }

  const host = env.SAFEPAY_ENVIRONMENT === 'sandbox'
    ? 'https://sandbox.api.getsafepay.com'
    : 'https://api.getsafepay.com'

  return new Safepay(env.SAFEPAY_SECRET_KEY, { authType: 'secret', host })
}

export async function createSafepayCheckout({ order, env = process.env }) {
  const client = getClient(env)
  const { data: session } = await client.payments.session.setup({
    merchant_api_key: env.SAFEPAY_MERCHANT_API_KEY,
    intent: 'CYBERSOURCE',
    mode: 'payment',
    currency: 'PKR',
    amount: Math.round(order.total * 100),
  })
  const trackerToken = session?.tracker?.token
  if (!trackerToken) throw new Error('Safepay did not return a payment tracker.')

  const { data: passport } = await client.client.passport.create()
  if (!passport?.token) throw new Error('Safepay did not return a checkout token.')

  const frontendOrigin = new URL(env.CLIENT_URL.split(',')[0].trim()).origin
  const redirectUrl = new URL('/order-success', frontendOrigin)
  redirectUrl.searchParams.set('order', String(order._id))
  redirectUrl.searchParams.set('payment', 'card')

  const cancelUrl = new URL(redirectUrl)
  cancelUrl.searchParams.set('cancelled', '1')

  const checkoutUrl = client.checkout.createCheckoutUrl({
    env: env.SAFEPAY_ENVIRONMENT,
    tbt: passport.token,
    tracker: trackerToken,
    source: 'hosted',
    order_id: order.orderNumber,
    redirect_url: redirectUrl.toString(),
    cancel_url: cancelUrl.toString(),
  })

  if (!checkoutUrl.startsWith('https://')) throw new Error('Safepay returned an invalid checkout URL.')
  return { trackerToken, checkoutUrl }
}

export async function getSafepayPaymentOutcome(trackerToken, env = process.env) {
  if (!trackerToken) throw new Error('A Safepay payment tracker is required for verification.')
  const client = getClient(env)
  const { data } = await client.reporter.payments.fetch(trackerToken)
  return mapSafepayPaymentOutcome(data)
}

export function mapSafepayPaymentOutcome(data) {
  const state = String(data?.state || data?.tracker?.state || '').toUpperCase()
  if (['TRACKER_ENDED', 'SUCCEEDED', 'SUCCESS', 'PAID'].includes(state)) return 'paid'
  if (['TRACKER_FAILED', 'TRACKER_CANCELLED', 'TRACKER_EXPIRED', 'FAILED', 'PAYMENT_FAILED', 'CANCELLED', 'EXPIRED'].includes(state)) return 'failed'
  return 'pending'
}

export function verifySafepaySignature(rawBody, signature, secret) {
  if (!Buffer.isBuffer(rawBody) || !signature || !secret) return false
  const expected = crypto.createHmac('sha512', secret).update(rawBody).digest()
  let received
  try {
    received = Buffer.from(signature, 'hex')
  } catch {
    return false
  }
  return received.length === expected.length && crypto.timingSafeEqual(received, expected)
}

export function hashAccessToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}
