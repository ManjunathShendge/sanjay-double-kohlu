import assert from 'node:assert/strict'

import { escapeHtml, newOrderAlertEmail, orderConfirmationEmail, orderDelayedEmail, orderDeliveredEmail, orderOutForDeliveryEmail, type EmailOrder } from '../src/features/notifications/templates'

const order: EmailOrder = {
  orderNumber: 'SDK-7Q4M9XKP',
  fullName: 'Ravi <script>alert(1)</script> Kumar',
  email: 'ravi@example.com',
  phone: '+91 98765 43210',
  address: { addressLine1: '12 MG Road & "Lane"', city: 'Pune', state: 'Maharashtra', postalCode: '411001', country: 'India' },
  deliveryNote: 'Leave with <b>guard</b>',
  items: [{ productName: 'Kachi Ghani Mustard Oil', variantLabel: '1 L', quantity: 2, lineTotalMinor: 49800 }],
  subtotalMinor: 49800,
  shippingMinor: 0,
  totalMinor: 49800,
  expectedOn: '2026-12-15',
  deliveryPerson: 'Ramesh <b>',
  deliveryPersonPhone: '9876543210',
}
const site = 'https://store.example'

assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;')

const confirmation = orderConfirmationEmail(order, site)
assert.match(confirmation.subject, /SDK-7Q4M9XKP/)
assert.ok(!confirmation.html.includes('<script>'), 'customer-typed values are escaped')
assert.ok(confirmation.html.includes('12 MG Road &amp; &quot;Lane&quot;'))
assert.ok(confirmation.html.includes('Rs. 498.00'), 'totals are formatted in rupees')
assert.ok(confirmation.text.includes('Kachi Ghani Mustard Oil\n  Rs. 249.00 × 2: Rs. 498.00'), 'plain-text version lists items')

assert.ok(confirmation.html.includes('Tuesday, 15 December'), 'the expected delivery date is shown')

const out = orderOutForDeliveryEmail(order, site)
assert.match(out.subject, /out for delivery/)
assert.ok(out.html.includes('Ramesh &lt;b&gt;'), 'the delivery person is escaped')
assert.ok(out.html.includes('tel:+919876543210'))
assert.ok(out.html.includes('https://store.example/order-confirmation?order=SDK-7Q4M9XKP'), 'links to the order page')
assert.ok(!orderOutForDeliveryEmail({ ...order, deliveryPerson: null }, site).html.includes('delivery person is'), 'no person line without a name')

const delayed = orderDelayedEmail({ ...order, revisedOn: '2026-12-18' }, site)
assert.ok(delayed.html.includes('Friday, 18 December') && delayed.text.includes('Friday, 18 December'), 'the revised date is shown')

{
  const key = '0b9c6f5e-3a43-4d6f-9d0a-2b1f7c8e4a11'
  const keyed = orderConfirmationEmail({ ...order, accessKey: key }, site)
  assert.ok(keyed.html.includes(`order-confirmation?order=SDK-7Q4M9XKP&amp;key=${key}`), 'the order link carries its key')
  assert.ok(keyed.text.includes(`order-confirmation?order=SDK-7Q4M9XKP&key=${key}`))
  assert.ok(!newOrderAlertEmail({ ...order, accessKey: key }, site).html.includes(key), 'the key is only sent to the customer')
}

assert.match(orderDeliveredEmail(order, site).subject, /delivered/)

const alert = newOrderAlertEmail(order, site)
assert.ok(alert.html.includes('https://store.example/admin/orders/SDK-7Q4M9XKP'))
assert.ok(alert.html.includes('Leave with &lt;b&gt;guard&lt;/b&gt;'), 'customer note is shown escaped to the owner')

console.log('Order email checks passed: escaping, totals, delivery dates, delivery person and admin links.')

// Cash on delivery: the customer is asked to keep the cash ready, and the owner to collect it.
{
  const cod = { ...order, cashDue: true }
  const confirmed = orderConfirmationEmail(cod, site)
  assert.ok(confirmed.html.includes('cash on delivery order is confirmed'))
  assert.ok(confirmed.html.includes('Cash on Delivery (COD)') && confirmed.html.includes('To pay on delivery'))
  assert.ok(confirmed.text.includes('Please keep Rs. 498.00 in cash ready'))
  assert.ok(orderOutForDeliveryEmail(cod, site).text.includes('in cash ready'))
  const alert = newOrderAlertEmail(cod, site)
  assert.match(alert.subject, /COD$/)
  assert.ok(alert.html.includes('New order created') && alert.html.includes('Cash on Delivery (COD)'))
  assert.ok(orderConfirmationEmail(order, site).html.includes('Paid online (Razorpay)'), 'online orders keep the paid wording')
}
console.log('Cash on delivery emails passed.')

// The receipt layout: unit price, SKU, placed time and the GST included in the total.
{
  const receipt: EmailOrder = {
    ...order,
    address: { addressLine1: 'wz-38, first floor, gali-17', city: 'west delhi', state: 'Delhi', postalCode: '110018', country: 'India' },
    placedAt: '2026-12-28T13:46:00Z',
    paymentMethod: 'cod',
    cashDue: true,
    items: [{ productName: 'Yellow Mustard Oil Rajasthan (Normal)', variantLabel: '1 Litre', sku: 'SKW-YMO-RJN-1L', quantity: 2, unitPriceMinor: 25500, lineTotalMinor: 51000, gstRatePercent: 5, imageUrl: 'https://cdn.sanity.io/images/p/production/oil.jpg?w=1200&auto=format' }],
    subtotalMinor: 51000,
    totalMinor: 51000,
  }
  const alert = newOrderAlertEmail(receipt, site)
  assert.ok(alert.html.includes('2 items'))
  assert.ok(alert.html.includes('#SDK-7Q4M9XKP · 7:16 pm · Dec 28'), 'order number with the time placed in India')
  assert.ok(alert.html.includes('Rs. 255.00 × 2') && alert.html.includes('SKU: SKW-YMO-RJN-1L'))
  assert.ok(alert.html.includes('(CGST + SGST 5.0%)') && alert.html.includes('Rs. 24.29'), 'GST included in a Delhi order')
  assert.ok(alert.text.includes('Tax (CGST + SGST 5.0%): Rs. 24.29'))
  assert.ok(alert.html.includes('src="https://cdn.sanity.io/images/p/production/oil.jpg?w=112&amp;h=112&amp;fit=crop&amp;fm=png"'), 'each item shows its photo')
  const foreign = newOrderAlertEmail({ ...receipt, items: receipt.items.map((item) => ({ ...item, imageUrl: 'https://evil.example/x.png' })) }, site)
  assert.ok(!foreign.html.includes('evil.example'), 'only Sanity CDN photos are shown')
  const noida = orderConfirmationEmail({ ...receipt, address: { ...receipt.address, state: 'Uttar Pradesh' } }, site)
  assert.ok(noida.html.includes('(IGST 5.0%)'), 'deliveries outside Delhi are charged IGST')
  const legacy = orderConfirmationEmail({ ...receipt, items: receipt.items.map((item) => ({ ...item, gstRatePercent: null })) }, site)
  assert.ok(!legacy.html.includes('GST'), 'no tax line for orders placed before rates were recorded')
}
console.log('Receipt layout passed.')
