import assert from 'node:assert/strict'
import crypto from 'node:crypto'

import { EMPTY_CUSTOMER, normalizeCustomer, validateCustomer } from '../src/features/checkout/model'
import { codUnavailableReason, COD_MAX_ORDER_MINOR, createOrderNumber, isOrderNumber, isPaymentMethod, normalizeOrderNumber, parseOrderContact, paymentLabel } from '../src/features/orders/model'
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

// Delivery steps
{
  const { validateFulfilmentChange, parseStockCount, validateDeliveryDate, deliveryOutlook, normalizeIndianPhone } = await import('../src/features/orders/model')
  const paid = { orderStatus: 'paid' as const, from: 'ordered' as const }
  assert.equal(validateFulfilmentChange({ ...paid, to: 'packing' }).ok, true)
  assert.equal(validateFulfilmentChange({ ...paid, to: 'packed' }).ok, true, 'packing can be skipped')
  assert.equal(validateFulfilmentChange({ ...paid, orderStatus: 'pending_payment', to: 'packing' }).ok, false, 'unpaid orders cannot be packed')
  assert.equal(validateFulfilmentChange({ ...paid, to: 'delivered' }).ok, false, 'cannot skip to delivered')
  assert.equal(validateFulfilmentChange({ ...paid, from: 'packed', to: 'delivered' }).ok, false, 'delivered only after going out for delivery')
  assert.equal(validateFulfilmentChange({ ...paid, from: 'packed', to: 'out_for_delivery' }).ok, false, 'going out needs a delivery person')
  const out = validateFulfilmentChange({ ...paid, from: 'packed', to: 'out_for_delivery', dispatch: { deliveryPerson: '  Ramesh   Kumar ', deliveryPersonPhone: '+91 98765-43210' } })
  assert.ok(out.ok && out.dispatch.deliveryPerson === 'Ramesh Kumar' && out.dispatch.deliveryPersonPhone === '9876543210', 'names and numbers are tidied')
  assert.equal(validateFulfilmentChange({ ...paid, from: 'packed', to: 'out_for_delivery', dispatch: { deliveryPerson: 'Ramesh', deliveryPersonPhone: '12345' } }).ok, false, 'a bad number is refused')
  assert.equal(validateFulfilmentChange({ ...paid, from: 'packed', to: 'out_for_delivery', dispatch: { deliveryPerson: 'Ramesh' } }).ok, true, 'the number is optional')
  const delivered = validateFulfilmentChange({ ...paid, from: 'out_for_delivery', to: 'delivered', dispatch: { receivedBy: ' Guard ' } })
  assert.ok(delivered.ok && delivered.forward && delivered.dispatch.receivedBy === 'Guard')
  const back = validateFulfilmentChange({ ...paid, from: 'delivered', to: 'out_for_delivery' })
  assert.ok(back.ok && !back.forward, 'one step back corrects a mistake, without a new delivery person')
  assert.equal(validateFulfilmentChange({ ...paid, from: 'out_for_delivery', to: 'packing' }).ok, false, 'only one step back')
  assert.equal(validateFulfilmentChange({ ...paid, to: 'ordered' }).ok, false)
  assert.equal(validateFulfilmentChange({ ...paid, to: 'shipped' }).ok, false, 'old courier steps are gone')

  assert.equal(normalizeIndianPhone('09876543210'), '9876543210')
  assert.equal(normalizeIndianPhone('5876543210'), null, 'Indian mobiles start with 6 to 9')

  const today = '2026-12-12'
  assert.deepEqual(validateDeliveryDate('2026-12-15', today), { ok: true, date: '2026-12-15' })
  assert.equal(validateDeliveryDate('2026-12-12', today).ok, true, 'today is allowed')
  assert.equal(validateDeliveryDate('2026-12-11', today).ok, false, 'past dates are refused')
  assert.equal(validateDeliveryDate('2027-03-01', today).ok, false, 'more than 60 days ahead is refused')
  assert.equal(validateDeliveryDate('2026-02-30', today).ok, false, 'impossible dates are refused')
  assert.equal(validateDeliveryDate('15/12/2026', today).ok, false)

  assert.deepEqual(deliveryOutlook({ fulfilment: 'packed', expectedOn: '2026-12-15', revisedOn: null }, today), { kind: 'expected', date: '2026-12-15' })
  assert.deepEqual(deliveryOutlook({ fulfilment: 'packed', expectedOn: '2026-12-10', revisedOn: null }, today), { kind: 'overdue', date: '2026-12-10' })
  assert.deepEqual(deliveryOutlook({ fulfilment: 'packed', expectedOn: '2026-12-10', revisedOn: '2026-12-14' }, today), { kind: 'delayed', date: '2026-12-14' })
  assert.deepEqual(deliveryOutlook({ fulfilment: 'delivered', expectedOn: '2026-12-10', revisedOn: '2026-12-14' }, today), { kind: 'delivered' })
  assert.deepEqual(deliveryOutlook({ fulfilment: 'ordered', expectedOn: null, revisedOn: null }, today), { kind: 'unknown' })

  assert.deepEqual(parseStockCount('25', 0), { ok: true, count: 25 })
  assert.equal(parseStockCount('3', 5).ok, false, 'stock cannot drop below held units')
  assert.equal(parseStockCount('-1', 0).ok, false)
  assert.equal(parseStockCount('2.5', 0).ok, false)
  assert.equal(parseStockCount('', 0).ok, false)
}
console.log('Delivery steps, delivery dates and stock checks passed.')

// Cash on delivery: allowed up to the limit, labelled until the cash is collected.
{
  assert.equal(isPaymentMethod('cod'), true)
  assert.equal(isPaymentMethod('online'), true)
  assert.equal(isPaymentMethod('card'), false)
  assert.equal(codUnavailableReason(COD_MAX_ORDER_MINOR), null)
  assert.match(codUnavailableReason(COD_MAX_ORDER_MINOR + 1) ?? '', /up to ₹5,000/)
  assert.equal(paymentLabel({ status: 'paid', paymentMethod: 'cod', cashCollected: false }), 'Cash on delivery')
  assert.equal(paymentLabel({ status: 'paid', paymentMethod: 'cod', cashCollected: true }), 'Cash collected')
  assert.equal(paymentLabel({ status: 'paid', paymentMethod: 'online', cashCollected: false }), 'Paid')
  assert.equal(paymentLabel({ status: 'cancelled', paymentMethod: 'cod', cashCollected: false }), 'Cancelled')
}
console.log('Cash on delivery checks passed.')

// Guest order lookup: order numbers typed loosely, and the checkout email or phone.
{
  assert.equal(normalizeOrderNumber('SDK-7Q4M9XKP'), 'SDK-7Q4M9XKP')
  assert.equal(normalizeOrderNumber(' sdk-7q4m 9xkp '), 'SDK-7Q4M9XKP', 'any case, with spaces')
  assert.equal(normalizeOrderNumber('7Q4M9XKP'), 'SDK-7Q4M9XKP', 'without the prefix')
  assert.equal(normalizeOrderNumber('SDKABCDE'), 'SDK-SDKABCDE', 'a suffix that starts with SDK')
  assert.equal(normalizeOrderNumber('SDKSDKABCDE'), 'SDK-SDKABCDE')
  assert.equal(normalizeOrderNumber('SDK-7Q4M9XK0'), null, 'characters never used')
  assert.equal(normalizeOrderNumber('SDK-7Q4M9XK'), null)
  assert.equal(normalizeOrderNumber(42), null)

  assert.deepEqual(parseOrderContact(' Asha@Example.com '), { email: 'asha@example.com', phone: null })
  assert.deepEqual(parseOrderContact('+91 98765 43210'), { email: null, phone: '9876543210' })
  assert.deepEqual(parseOrderContact('098765-43210'), { email: null, phone: '9876543210' })
  assert.equal(parseOrderContact('98765'), null, 'too few digits to prove anything')
  assert.equal(parseOrderContact('asha@'), null)
  assert.equal(parseOrderContact('call 9876543210'), null, 'only digits and phone punctuation')
  assert.equal(parseOrderContact(''), null)
  assert.equal(parseOrderContact(null), null)
}
console.log('Guest order lookup checks passed.')
