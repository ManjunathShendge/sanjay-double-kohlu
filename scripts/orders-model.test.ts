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

// Fulfilment steps
{
  const { validateFulfilmentChange, parseStockCount } = await import('../src/features/orders/model')
  const paid = { orderStatus: 'paid' as const, from: 'unfulfilled' as const }
  assert.equal(validateFulfilmentChange({ ...paid, to: 'packed' }).ok, true)
  assert.equal(validateFulfilmentChange({ ...paid, orderStatus: 'pending_payment', to: 'packed' }).ok, false, 'unpaid orders cannot be packed')
  assert.equal(validateFulfilmentChange({ ...paid, to: 'delivered' }).ok, false, 'cannot skip to delivered')
  assert.equal(validateFulfilmentChange({ ...paid, to: 'shipped' }).ok, false, 'shipping needs a tracking number')
  assert.equal(validateFulfilmentChange({ ...paid, to: 'shipped', shipment: { trackingNumber: ' AWB123 ' } }).ok, true, 'packing can be skipped')
  assert.equal(validateFulfilmentChange({ ...paid, from: 'shipped', to: 'packed' }).ok, true, 'one step back corrects a mistake')
  const back = validateFulfilmentChange({ ...paid, from: 'delivered', to: 'shipped' })
  assert.ok(back.ok && !back.recordsShipment, 'stepping back to shipped keeps the existing tracking')
  assert.equal(validateFulfilmentChange({ ...paid, to: 'unfulfilled' }).ok, false)
  assert.equal(validateFulfilmentChange({ ...paid, to: 'lost' }).ok, false)
  assert.equal(validateFulfilmentChange({ ...paid, to: 'shipped', shipment: { trackingNumber: 'A1', trackingUrl: 'javascript:alert(1)' } }).ok, false, 'tracking links must be https')
  const shipped = validateFulfilmentChange({ ...paid, to: 'shipped', shipment: { courier: ' Delhivery ', trackingNumber: ' AWB123 ', trackingUrl: 'https://track.example/AWB123' } })
  assert.ok(shipped.ok && shipped.shipment.courier === 'Delhivery' && shipped.shipment.trackingNumber === 'AWB123')

  assert.deepEqual(parseStockCount('25', 0), { ok: true, count: 25 })
  assert.equal(parseStockCount('3', 5).ok, false, 'stock cannot drop below held units')
  assert.equal(parseStockCount('-1', 0).ok, false)
  assert.equal(parseStockCount('2.5', 0).ok, false)
  assert.equal(parseStockCount('', 0).ok, false)
}
console.log('Fulfilment and stock checks passed.')
