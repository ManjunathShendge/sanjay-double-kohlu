import assert from 'node:assert/strict'
import crypto from 'node:crypto'

import { EMPTY_CUSTOMER, normalizeCustomer, validateCustomer } from '../src/features/checkout/model'
import { createOrderNumber, isOrderNumber } from '../src/features/orders/model'
import { verifyCheckoutSignature, verifyWebhookSignature } from '../src/features/payments/signature'

// Checkout signature: HMAC-SHA256 of "order_id|payment_id" with the key secret.
const secret = 'test_secret'
const sign = (payload: string, key = secret) => crypto.createHmac('sha256', key).update(payload).digest('hex')
const checkoutSignature = sign('order_123|pay_456')
assert.equal(verifyCheckoutSignature('order_123', 'pay_456', checkoutSignature, secret), true)
assert.equal(verifyCheckoutSignature('order_123', 'pay_999', checkoutSignature, secret), false, 'other payment id')
assert.equal(verifyCheckoutSignature('order_123', 'pay_456', sign('order_123|pay_456', 'wrong'), secret), false, 'wrong secret')
assert.equal(verifyCheckoutSignature('order_123', 'pay_456', 'short', secret), false, 'malformed signature')
assert.equal(verifyCheckoutSignature('order_123', 'pay_456', checkoutSignature, ''), false, 'missing secret')

// Webhook signature covers the raw body exactly.
const body = JSON.stringify({ event: 'payment.captured', payload: {} })
assert.equal(verifyWebhookSignature(body, sign(body), secret), true)
assert.equal(verifyWebhookSignature(`${body} `, sign(body), secret), false, 'body changed')
assert.equal(verifyWebhookSignature(body, '', secret), false, 'missing header')

// Customer details are trimmed, unknown fields dropped, and validated on the server too.
const valid = normalizeCustomer({
  fullName: '  Asha Patel ',
  email: 'asha@example.com',
  phone: '+91 98765 43210',
  addressLine1: '12 Market Road',
  city: 'Indore',
  state: 'Madhya Pradesh',
  postalCode: '452001',
  country: 'India',
  admin: true,
})
assert.equal(valid.fullName, 'Asha Patel')
assert.equal('admin' in valid, false)
assert.deepEqual(validateCustomer(valid), {})
assert.ok(validateCustomer(EMPTY_CUSTOMER).fullName)
assert.ok(validateCustomer({ ...valid, postalCode: '4520' }).postalCode, 'Indian PIN codes have 6 digits')
assert.ok(validateCustomer({ ...valid, email: 'not-an-email' }).email)
assert.ok(validateCustomer({ ...valid, deliveryNote: 'x'.repeat(501) }).deliveryNote, 'length limits')
assert.ok(Object.values(normalizeCustomer(null)).every((value) => value === ''), 'non-object input becomes blank fields')
assert.ok(validateCustomer(normalizeCustomer(null)).country)

// Order numbers are unambiguous and recognisable.
const numbers = new Set(Array.from({ length: 500 }, createOrderNumber))
assert.equal(numbers.size, 500)
for (const number of numbers) assert.ok(isOrderNumber(number), number)
assert.equal(isOrderNumber('SDK-0OIL1234'), false)
assert.equal(isOrderNumber("SDK-ABCDEFGH' OR 1=1"), false)

console.log('Order and payment model checks passed: signatures, customer validation and order numbers.')
