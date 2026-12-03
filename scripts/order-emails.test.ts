import assert from 'node:assert/strict'

import { escapeHtml, newOrderAlertEmail, orderConfirmationEmail, orderShippedEmail, type EmailOrder } from '../src/features/notifications/templates'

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
  courier: 'Delhivery',
  trackingNumber: 'AWB123',
  trackingUrl: 'https://track.example/AWB123?a=1&b=2',
}
const site = 'https://store.example'

assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;')

const confirmation = orderConfirmationEmail(order, site)
assert.match(confirmation.subject, /SDK-7Q4M9XKP/)
assert.ok(!confirmation.html.includes('<script>'), 'customer-typed values are escaped')
assert.ok(confirmation.html.includes('12 MG Road &amp; &quot;Lane&quot;'))
assert.ok(confirmation.html.includes('₹498'), 'totals are formatted in rupees')
assert.ok(confirmation.text.includes('Kachi Ghani Mustard Oil (1 L) × 2'), 'plain-text version lists items')

const shipped = orderShippedEmail(order, site)
assert.ok(shipped.html.includes('AWB123'))
assert.ok(shipped.html.includes('href="https://track.example/AWB123?a=1&amp;b=2"'), 'tracking link is escaped inside the attribute')
assert.ok(!orderShippedEmail({ ...order, trackingUrl: null }, site).html.includes('Track your parcel'), 'no button without a link')

const alert = newOrderAlertEmail(order, site)
assert.ok(alert.html.includes('https://store.example/admin/orders/SDK-7Q4M9XKP'))
assert.ok(alert.html.includes('Leave with &lt;b&gt;guard&lt;/b&gt;'), 'customer note is shown escaped to the owner')

console.log('Order email checks passed: escaping, totals, tracking links and admin links.')
