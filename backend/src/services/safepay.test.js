import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import test from 'node:test'
import {
  getSafepayPaymentOutcome,
  hashAccessToken,
  isSafepayConfigured,
  mapSafepayPaymentOutcome,
  verifySafepaySignature,
} from './safepay.js'

test('Safepay card checkout is enabled only with complete merchant and webhook configuration', () => {
  const completeConfig = {
    CLIENT_URL: 'https://restaurant.example',
    SAFEPAY_ENVIRONMENT: 'sandbox',
    SAFEPAY_SECRET_KEY: 'secret',
    SAFEPAY_MERCHANT_API_KEY: 'merchant',
    SAFEPAY_WEBHOOK_SECRET: 'webhook',
  }

  assert.equal(isSafepayConfigured(completeConfig), true)
  assert.equal(isSafepayConfigured({ ...completeConfig, SAFEPAY_WEBHOOK_SECRET: '' }), false)
  assert.equal(isSafepayConfigured({ ...completeConfig, SAFEPAY_ENVIRONMENT: 'staging' }), false)
  assert.equal(isSafepayConfigured({ ...completeConfig, CLIENT_URL: 'not-a-url' }), false)
  assert.equal(isSafepayConfigured({ ...completeConfig, NODE_ENV: 'production', CLIENT_URL: 'http://restaurant.example' }), false)
})

test('Safepay webhook signatures are checked against the exact raw request body', () => {
  const secret = 'test-webhook-secret'
  const body = Buffer.from('{"type":"payment.succeeded"}')
  const signature = crypto.createHmac('sha512', secret).update(body).digest('hex')

  assert.equal(verifySafepaySignature(body, signature, secret), true)
  assert.equal(verifySafepaySignature(body, `${signature.slice(0, -2)}00`, secret), false)
  assert.equal(verifySafepaySignature(Buffer.from('{}'), signature, secret), false)
  assert.equal(verifySafepaySignature('{}', signature, secret), false)
})

test('provider states are mapped without treating unknown states as successful', async () => {
  assert.equal(mapSafepayPaymentOutcome({ state: 'TRACKER_ENDED' }), 'paid')
  assert.equal(mapSafepayPaymentOutcome({ state: 'TRACKER_CANCELLED' }), 'failed')
  assert.equal(mapSafepayPaymentOutcome({ state: 'PROCESSING' }), 'pending')
  await assert.rejects(getSafepayPaymentOutcome('', {}), /payment tracker is required/)
})

test('access tokens are stored as deterministic one-way hashes', () => {
  assert.equal(hashAccessToken('return-token'), hashAccessToken('return-token'))
  assert.notEqual(hashAccessToken('return-token'), hashAccessToken('different-token'))
})
