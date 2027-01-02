// Order email content: branded HTML with a plain-text twin. Every value from the
// order is escaped, since names and addresses are typed by customers.

import { gstLabel, includedGst, type PaymentMethod } from '@/features/orders/model'

export interface EmailOrder {
  orderNumber: string
  /** The order's secret key, so its links open on any device without signing in. */
  accessKey?: string
  fullName: string
  email: string
  phone: string
  address: { addressLine1: string; addressLine2?: string; city: string; state: string; postalCode: string; country: string }
  deliveryNote: string | null
  /** When the order was placed (ISO timestamp). */
  placedAt?: string
  paymentMethod?: PaymentMethod
  items: Array<{
    productName: string; variantLabel: string; quantity: number; lineTotalMinor: number
    sku?: string; unitPriceMinor?: number
    /** GST included in the price, as recorded at checkout. */
    gstRatePercent?: number | null
    /** Sanity CDN photo of the pack, saved at checkout. */
    imageUrl?: string | null
  }>
  subtotalMinor: number
  shippingMinor: number
  /** Offers applied when the order was placed. */
  offers?: Array<{ name: string; code: string | null; amountMinor: number; type?: string }>
  totalMinor: number
  /** Expected delivery date (YYYY-MM-DD), and the revised one while delayed. */
  expectedOn?: string | null
  revisedOn?: string | null
  deliveryPerson?: string | null
  deliveryPersonPhone?: string | null
  /** Cash on delivery, with the cash not yet collected. */
  cashDue?: boolean
}

const BRAND = 'Sanjay Kohlu Wale India Private Limited'
const STORE_ADDRESS = 'Main Pandav Road, Sunder Park, Shahdara, Delhi'

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

const deliveryDay = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
/** "Tuesday, 15 December" for a YYYY-MM-DD date. */
const longDate = (date: string) => deliveryDay.format(new Date(`${date}T00:00:00Z`))

const rupees = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
/** "Rs. 1,510.00", as on the printed receipt. */
const inr = (minor: number) => `Rs. ${rupees.format(minor / 100)}`

const placedTime = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })
const placedDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'Asia/Kolkata' })
/** "#SDK-7Q4M9XKP · 7:16 pm · Dec 28" */
function orderLine(order: EmailOrder) {
  if (!order.placedAt) return `#${order.orderNumber}`
  const at = new Date(order.placedAt)
  return `#${order.orderNumber} · ${placedTime.format(at).toLowerCase()} · ${placedDay.format(at)}`
}

const itemCount = (order: EmailOrder) => order.items.reduce((total, item) => total + item.quantity, 0)
const paymentMethodOf = (order: EmailOrder): PaymentMethod => order.paymentMethod ?? (order.cashDue ? 'cod' : 'online')
const paymentName = (order: EmailOrder) => (paymentMethodOf(order) === 'cod' ? 'Cash on Delivery (COD)' : 'Paid online (Razorpay)')

/** GST included in the order, one row per rate. Shipping offers do not change it. */
function taxRows(order: EmailOrder) {
  const itemDiscount = (order.offers ?? []).filter((offer) => offer.type !== 'free_shipping').reduce((total, offer) => total + offer.amountMinor, 0)
  return includedGst(order.items.map((item) => ({ amountMinor: item.lineTotalMinor, ratePercent: item.gstRatePercent })), itemDiscount)
    .map((row) => ({ label: gstLabel(row.ratePercent, order.address.state), taxMinor: row.taxMinor }))
}

function addressLines(order: EmailOrder) {
  const a = order.address
  return [order.fullName, a.addressLine1, a.addressLine2, `${a.city}, ${a.state} ${a.postalCode}`, a.country, order.phone].filter(Boolean) as string[]
}

/** Name, street on one line, then "west delhi, Delhi 110018", as the receipt prints it. */
function receiptAddressLines(order: EmailOrder) {
  const a = order.address
  return [order.fullName, [a.addressLine1, a.addressLine2].filter(Boolean).join(', '), `${a.city}, ${a.state} ${a.postalCode}`, order.phone]
}

// Shown in every email's help panel. Kept here so emails render without a CMS call.
const CONTACT = { phone: '+91 80767 53352', tel: '+918076753352', whatsapp: '918076753352', email: 'sanjaykolhuwaleindiapvtltd@gmail.com' }

const SERIF = "Georgia,'Times New Roman',serif"
const SANS = 'Helvetica,Arial,sans-serif'

function helpPanel() {
  const link = 'color:#13205a;text-decoration:none;font-weight:bold'
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:32px;background:#f8f4ec;border:1px solid #e4dac5"><tr><td style="padding:20px 24px">
<p style="font-family:${SERIF};font-size:18px;color:#13205a;margin:0 0 6px">Need help with your order?</p>
<p style="font-size:14px;line-height:1.7;color:#63667a;margin:0">
Call <a href="tel:${CONTACT.tel}" style="${link}">${CONTACT.phone}</a> &nbsp;·&nbsp;
<a href="https://wa.me/${CONTACT.whatsapp}" style="${link}">WhatsApp us</a><br>
or reply to this email. We usually answer within a few hours.</p>
</td></tr></table>`
}

/** `forOwner` drops the customer help panel and footnote from the shop's own alerts. */
function layout({ preheader, heading, intro, body, siteUrl, forOwner = false }: { preheader: string; heading: string; intro: string; body: string; siteUrl: string; forOwner?: boolean }) {
  const site = escapeHtml(siteUrl)
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;padding:0;background:#f8f4ec;font-family:${SANS};color:#161a2e;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f4ec"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fffdf8;border:1px solid #e4dac5">
<tr><td style="background:#c9a24a;height:4px;line-height:4px;font-size:0">&nbsp;</td></tr>
<tr><td align="center" style="padding:32px 32px 20px">
<a href="${site}" style="text-decoration:none"><img src="${site}/brand/logo-email.png" width="96" alt="${BRAND}" style="display:block;width:96px;height:auto;border:0;margin:0 auto 14px;font-family:${SERIF};color:#13205a"></a>
<div style="font-family:${SERIF};font-size:17px;letter-spacing:1px;color:#13205a;text-transform:uppercase">Sanjay Kohlu Wale</div>
<div style="font-size:10px;letter-spacing:3px;color:#85641a;text-transform:uppercase;margin-top:4px">India Private Limited</div>
</td></tr>
<tr><td style="padding:0 32px"><div style="border-top:1px solid #e4dac5;font-size:0;line-height:0">&nbsp;</div></td></tr>
<tr><td style="padding:32px 32px 36px">
<h1 style="font-family:${SERIF};font-weight:normal;font-size:28px;line-height:1.25;color:#13205a;margin:0 0 12px">${escapeHtml(heading)}</h1>
<p style="font-size:15px;line-height:1.65;color:#4a4e63;margin:0 0 24px">${intro}</p>
${body}
${forOwner ? '' : helpPanel()}
</td></tr>
<tr><td style="background:#070d26;padding:28px 32px;text-align:center">
<div style="font-family:${SERIF};font-size:15px;color:#ffffff">Pure oils. Traditional roots.</div>
<div style="font-size:11px;letter-spacing:2px;color:#e6c97a;text-transform:uppercase;margin-top:6px">Kachi ghani oils &amp; pure desi ghee</div>
<p style="font-size:12px;line-height:1.7;color:#b9bccb;margin:16px 0 0">
<a href="${site}" style="color:#e6c97a;text-decoration:none">${escapeHtml(siteUrl.replace(/^https?:\/\//, ''))}</a> &nbsp;·&nbsp;
<a href="mailto:${CONTACT.email}" style="color:#e6c97a;text-decoration:none">${CONTACT.email}</a><br>
© ${new Date().getFullYear()} ${BRAND}</p>
</td></tr></table>
${forOwner ? '' : `<p style="font-size:11px;line-height:1.6;color:#8a8d9c;margin:16px 0 0;max-width:560px">You are receiving this email because you placed an order at ${escapeHtml(siteUrl.replace(/^https?:\/\//, ''))}.</p>`}
</td></tr></table></body></html>`
}

/** The three stages of a new order, with the first one current. */
function nextSteps() {
  const step = (n: string, title: string, detail: string, active: boolean) => `<tr>
<td width="36" valign="top" style="padding:0 0 14px"><div style="width:26px;height:26px;line-height:26px;text-align:center;font-size:12px;font-weight:bold;${active ? 'background:#13205a;color:#ffffff' : 'background:#f3e8cc;color:#85641a'}">${n}</div></td>
<td valign="top" style="padding:3px 0 14px;font-size:14px;line-height:1.5;color:#13205a"><strong>${title}</strong><br><span style="color:#63667a;font-size:13px">${detail}</span></td></tr>`
  return `<p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#85641a;margin:28px 0 12px">What happens next</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${step('1', 'Packed fresh', 'We pack your order from the latest batch.', true)}
${step('2', 'Out for delivery', 'We email you with your delivery person’s name and number.', false)}
${step('3', 'Delivered', 'Enjoy, and tell us how you liked it.', false)}
</table>`
}

const LABEL = 'font-size:15px;font-weight:bold;color:#161a2e;margin:28px 0 12px'
const ROW = 'padding:4px 0;font-size:14px;line-height:1.5;color:#161a2e'
const MUTED = 'color:#63667a'
const amountCell = (value: string, style = '') => `<td valign="top" style="${ROW};text-align:right;white-space:nowrap;${style}">${value}</td>`
const unitPrice = (item: EmailOrder['items'][number]) => item.unitPriceMinor ?? Math.round(item.lineTotalMinor / item.quantity)

/**
 * A 56px square thumbnail, cropped by the Sanity CDN as a PNG, which every email client
 * shows. Only Sanity CDN photos are used; without one the box stays empty so rows line up.
 */
function thumbnail(item: EmailOrder['items'][number]) {
  const box = 'width:56px;height:56px;border:1px solid #e4dac5;border-radius:8px;overflow:hidden;background:#ffffff'
  if (!item.imageUrl?.startsWith('https://cdn.sanity.io/images/')) return `<div style="${box}">&nbsp;</div>`
  const src = `${item.imageUrl.split('?')[0]}?w=112&h=112&fit=crop&fm=png`
  return `<div style="${box}"><img src="${escapeHtml(src)}" width="56" height="56" alt="${escapeHtml(item.productName)}" style="display:block;width:56px;height:56px;border:0"></div>`
}

/** The receipt: each item at its unit price, then subtotal, shipping, included GST and total. */
function orderSummary(order: EmailOrder) {
  const rows = order.items.map((item) => {
    const detail = [escapeHtml(item.variantLabel), item.sku ? `SKU: ${escapeHtml(item.sku)}` : ''].filter(Boolean).join(' &nbsp;•&nbsp; ')
    return `<tr><td style="padding:12px 0;border-bottom:1px solid #e4dac5"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td width="70" valign="top">${thumbnail(item)}</td>
<td valign="top" style="font-size:14px;line-height:1.6;color:#161a2e">${escapeHtml(item.productName)}<br>
<span style="${MUTED}">${inr(unitPrice(item))} × ${item.quantity}</span><br><span style="${MUTED};font-size:13px">${detail}</span></td></tr></table></td>
<td valign="top" style="padding:12px 0;border-bottom:1px solid #e4dac5;font-size:14px;line-height:1.6;color:#161a2e;text-align:right;white-space:nowrap"><br>${inr(item.lineTotalMinor)}</td></tr>`
  }).join('')
  const offers = (order.offers ?? []).map((offer) => `<tr><td style="${ROW};color:#85641a">${escapeHtml(offer.name)}${offer.code ? ` (${escapeHtml(offer.code)})` : ''}</td>${amountCell(`−${inr(offer.amountMinor)}`, 'color:#85641a')}</tr>`).join('')
  const taxes = taxRows(order).map((row) => `<tr><td style="${ROW}">Tax<br><span style="${MUTED}">(${row.label})</span></td>${amountCell(inr(row.taxMinor))}</tr>`).join('')
  return `<p style="${LABEL}">Order summary</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}
<tr><td style="${ROW};padding-top:14px">Subtotal</td>${amountCell(inr(order.subtotalMinor), 'padding-top:14px;font-weight:bold')}</tr>
${offers}
<tr><td style="${ROW}">Shipping<br><span style="${MUTED}">(Standard)</span></td>${amountCell(inr(order.shippingMinor))}</tr>
${taxes}
<tr><td style="padding:16px 0 4px;border-top:1px solid #e4dac5;font-size:18px;font-weight:bold;color:#161a2e">Total</td><td style="padding:16px 0 4px;border-top:1px solid #e4dac5;font-size:18px;font-weight:bold;color:#161a2e;text-align:right;white-space:nowrap">${inr(order.totalMinor)}</td></tr></table>`
}

function paymentBlock(order: EmailOrder) {
  return `<p style="${LABEL}">Payment</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="${ROW}">${paymentName(order)}${order.cashDue ? `<br><span style="${MUTED}">To pay on delivery</span>` : ''}</td>${amountCell(inr(order.totalMinor))}</tr></table>`
}

function shippingBlock(order: EmailOrder) {
  return `<p style="${LABEL}">Shipping</p>
<p style="font-size:14px;line-height:1.6;color:#161a2e;margin:0 0 12px">Standard</p>
<p style="font-size:14px;line-height:1.6;color:#161a2e;margin:0">${receiptAddressLines(order).map(escapeHtml).join('<br>')}</p>`
}

const receipt = (order: EmailOrder) => orderSummary(order) + paymentBlock(order) + shippingBlock(order)

function addressBlock(order: EmailOrder) {
  return `<p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#85641a;margin:24px 0 6px">Delivering to</p>
<p style="font-size:14px;line-height:1.6;color:#13205a;margin:0">${addressLines(order).map(escapeHtml).join('<br>')}</p>`
}

/** The receipt as plain text. */
function textReceipt(order: EmailOrder) {
  const items = order.items.map((item) =>
    `${item.productName}\n  ${inr(unitPrice(item))} × ${item.quantity}: ${inr(item.lineTotalMinor)}\n  ${item.variantLabel}${item.sku ? ` • SKU: ${item.sku}` : ''}`)
  return [
    'Order summary', ...items, '',
    `Subtotal: ${inr(order.subtotalMinor)}`,
    ...(order.offers ?? []).map((offer) => `${offer.name}${offer.code ? ` (${offer.code})` : ''}: −${inr(offer.amountMinor)}`),
    `Shipping (Standard): ${inr(order.shippingMinor)}`,
    ...taxRows(order).map((row) => `Tax (${row.label}): ${inr(row.taxMinor)}`),
    `Total: ${inr(order.totalMinor)}`, '',
    `Payment: ${paymentName(order)}, ${inr(order.totalMinor)}`, '',
    'Shipping: Standard', ...receiptAddressLines(order),
  ].join('\n')
}

const orderBadge = (orderNumber: string) =>
  `<p style="margin:0 0 20px"><span style="display:inline-block;background:#f3e8cc;color:#85641a;font-size:13px;padding:6px 12px;letter-spacing:1px">Order ${escapeHtml(orderNumber)}</span></p>`

const button = (href: string, label: string) =>
  `<p style="margin:20px 0 0"><a href="${escapeHtml(href)}" style="display:inline-block;background:#13205a;color:#ffffff;text-decoration:none;font-size:13px;letter-spacing:2px;text-transform:uppercase;padding:14px 24px">${escapeHtml(label)}</a></p>`

const orderLink = (order: EmailOrder, siteUrl: string) =>
  `${siteUrl}/order-confirmation?order=${encodeURIComponent(order.orderNumber)}${order.accessKey ? `&key=${encodeURIComponent(order.accessKey)}` : ''}`

const firstNameOf = (order: EmailOrder) => order.fullName.split(' ')[0] || order.fullName


export function orderConfirmationEmail(order: EmailOrder, siteUrl: string) {
  const firstName = firstNameOf(order)
  const expected = order.expectedOn ? ` Expected delivery: <strong>${longDate(order.expectedOn)}</strong>.` : ''
  return {
    subject: `Order confirmed: ${order.orderNumber}`,
    html: layout({
      preheader: `Thank you, ${firstName}. We are preparing your order.`,
      heading: 'Thank you for your order',
      intro: `Namaste ${escapeHtml(firstName)}, ${order.cashDue ? `your cash on delivery order is confirmed and we are preparing it. Please keep <strong>${inr(order.totalMinor)}</strong> in cash ready for the delivery person.` : 'your payment was received and we are preparing your order.'}${expected} We will email you again when it is out for delivery.`,
      body: orderBadge(orderLine(order)) + receipt(order) + button(orderLink(order, siteUrl), 'View your order') + nextSteps(),
      siteUrl,
    }),
    text: `Thank you for your order, ${firstName}.\n\n${orderLine(order)}\n${order.expectedOn ? `Expected delivery: ${longDate(order.expectedOn)}\n` : ''}${order.cashDue ? `Please keep ${inr(order.totalMinor)} in cash ready on delivery.\n` : ''}\n${textReceipt(order)}\n\nView your order: ${orderLink(order, siteUrl)}\nWe will email you again when it is out for delivery.\n\nNeed help? Call or WhatsApp ${CONTACT.phone}, or reply to this email.\n${siteUrl}`,
  }
}

export function orderOutForDeliveryEmail(order: EmailOrder, siteUrl: string) {
  const firstName = firstNameOf(order)
  const person = order.deliveryPerson
    ? `<p style="font-size:15px;line-height:1.6;color:#13205a;margin:0">Your delivery person is <strong>${escapeHtml(order.deliveryPerson)}</strong>${order.deliveryPersonPhone ? `, <a href="tel:+91${escapeHtml(order.deliveryPersonPhone)}" style="color:#85641a">${escapeHtml(order.deliveryPersonPhone)}</a>` : ''}.</p>`
    : ''
  return {
    subject: `Your order ${order.orderNumber} is out for delivery`,
    html: layout({
      preheader: 'Your order is out for delivery.',
      heading: 'Out for delivery',
      intro: `Good news, ${escapeHtml(firstName)}: your order has left our kohlu and will reach you soon. Please keep your phone handy${order.cashDue ? ` and ${inr(order.totalMinor)} in cash ready` : ''}.`,
      body: orderBadge(order.orderNumber) + person + button(orderLink(order, siteUrl), 'Track your order') + addressBlock(order),
      siteUrl,
    }),
    text: `Your order ${order.orderNumber} is out for delivery.\n${order.cashDue ? `Please keep ${inr(order.totalMinor)} in cash ready.\n` : ''}${order.deliveryPerson ? `Delivery person: ${order.deliveryPerson}${order.deliveryPersonPhone ? `, ${order.deliveryPersonPhone}` : ''}\n` : ''}\nDelivering to:\n${addressLines(order).join('\n')}\n\nTrack your order: ${orderLink(order, siteUrl)}`,
  }
}

export function orderDelayedEmail(order: EmailOrder & { revisedOn: string }, siteUrl: string) {
  const firstName = firstNameOf(order)
  return {
    subject: `Delivery update for order ${order.orderNumber}`,
    html: layout({
      preheader: `Your order is now expected on ${longDate(order.revisedOn)}.`,
      heading: 'Your delivery is delayed',
      intro: `Sorry, ${escapeHtml(firstName)}: your order is taking longer than we promised. It is now expected on <strong>${longDate(order.revisedOn)}</strong>.`,
      body: orderBadge(order.orderNumber) + button(orderLink(order, siteUrl), 'Track your order') + addressBlock(order),
      siteUrl,
    }),
    text: `Sorry, ${firstName}: your order ${order.orderNumber} is delayed. It is now expected on ${longDate(order.revisedOn)}.\n\nTrack your order: ${orderLink(order, siteUrl)}`,
  }
}

export function orderDeliveredEmail(order: EmailOrder, siteUrl: string) {
  const firstName = firstNameOf(order)
  return {
    subject: `Order ${order.orderNumber} delivered`,
    html: layout({
      preheader: 'Your order has been delivered.',
      heading: 'Delivered',
      intro: `Your order has been delivered, ${escapeHtml(firstName)}. Thank you for choosing us. If anything is not right, just reply to this email.`,
      body: orderBadge(orderLine(order)) + orderSummary(order),
      siteUrl,
    }),
    text: `Your order ${order.orderNumber} has been delivered. Thank you for choosing us.\nIf anything is not right, just reply to this email.\n${siteUrl}`,
  }
}

/**
 * The order receipt in the store's printed format: shop and address, "New order created",
 * order number and time, then the order summary, payment and shipping. The new-order
 * email, the admin receipt and the printed slip all use it. `viewOrderUrl` adds the
 * "View order" button (not on paper).
 */
export function orderReceiptHtml(order: EmailOrder, viewOrderUrl?: string) {
  const count = itemCount(order)
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;font-family:${SANS};color:#161a2e">
<tr><td><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td valign="top" style="font-size:15px;font-weight:bold;line-height:1.35;color:#161a2e;padding-right:14px">Sanjay<br>Kohlu<br>Wale</td>
<td valign="top" style="font-size:14px;line-height:1.5;color:#4a4e63">${STORE_ADDRESS}</td></tr></table></td></tr>
<tr><td style="padding-top:28px"><h1 style="font-size:26px;font-weight:bold;color:#161a2e;margin:0">New order created <span style="font-size:14px;font-weight:normal;color:#4a4e63">${count} item${count === 1 ? '' : 's'}</span></h1>
<p style="font-size:14px;color:#63667a;margin:6px 0 0">${escapeHtml(orderLine(order))}</p>
${viewOrderUrl ? `<p style="margin:16px 0 0"><a href="${escapeHtml(viewOrderUrl)}" style="display:inline-block;border:1px solid #c4c6d0;border-radius:6px;color:#4a4e63;text-decoration:none;font-size:14px;padding:9px 14px">View order</a></p>` : ''}
${order.deliveryNote ? `<p style="font-size:13px;line-height:1.6;color:#63667a;margin:18px 0 0"><strong style="color:#161a2e">Customer note:</strong> ${escapeHtml(order.deliveryNote)}</p>` : ''}
${receipt(order)}
</td></tr></table>`
}

/** The shop's new-order alert: the order receipt. */
export function newOrderAlertEmail(order: EmailOrder, siteUrl: string) {
  const adminUrl = `${siteUrl}/admin/orders/${order.orderNumber}`
  const count = itemCount(order)
  const heading = 'New order created'
  return {
    subject: `New order ${order.orderNumber} · ${inr(order.totalMinor)}${paymentMethodOf(order) === 'cod' ? ' · COD' : ''}`,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${heading}</title></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:${SANS};color:#161a2e;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(`${order.fullName} · ${inr(order.totalMinor)} · ${paymentName(order)}`)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 16px">
${orderReceiptHtml(order, adminUrl)}
</td></tr></table></body></html>`,
    text: `${heading} · ${count} item${count === 1 ? '' : 's'}
${orderLine(order)}
${order.deliveryNote ? `Customer note: ${order.deliveryNote}
` : ''}
${textReceipt(order)}

View order: ${adminUrl}`,
  }
}
