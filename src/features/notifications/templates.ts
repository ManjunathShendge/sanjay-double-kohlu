// Order email content: branded HTML with a plain-text twin. Every value from the
// order is escaped, since names and addresses are typed by customers.

export interface EmailOrder {
  orderNumber: string
  fullName: string
  email: string
  phone: string
  address: { addressLine1: string; addressLine2?: string; city: string; state: string; postalCode: string; country: string }
  deliveryNote: string | null
  items: Array<{ productName: string; variantLabel: string; quantity: number; lineTotalMinor: number }>
  subtotalMinor: number
  shippingMinor: number
  /** Offers applied when the order was placed. */
  offers?: Array<{ name: string; code: string | null; amountMinor: number }>
  totalMinor: number
  courier?: string | null
  trackingNumber?: string | null
  trackingUrl?: string | null
}

const BRAND = 'Sanjay Double Kohlu Brand'

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

const inr = (minor: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(minor / 100)

function addressLines(order: EmailOrder) {
  const a = order.address
  return [order.fullName, a.addressLine1, a.addressLine2, `${a.city}, ${a.state} ${a.postalCode}`, a.country, order.phone].filter(Boolean) as string[]
}

function layout({ preheader, heading, intro, body, siteUrl }: { preheader: string; heading: string; intro: string; body: string; siteUrl: string }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;background:#f8f4ec;font-family:Helvetica,Arial,sans-serif;color:#161a2e">
<span style="display:none;max-height:0;overflow:hidden">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f4ec;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fffdf8;border:1px solid #e4dac5">
<tr><td style="background:#070d26;padding:28px 32px;text-align:center">
<div style="font-family:Georgia,serif;font-size:24px;color:#ffffff">${BRAND}</div>
<div style="font-size:11px;letter-spacing:3px;color:#e6c97a;text-transform:uppercase;margin-top:6px">Pure oils &amp; desi ghee</div>
</td></tr>
<tr><td style="padding:32px">
<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:28px;color:#13205a;margin:0 0 12px">${escapeHtml(heading)}</h1>
<p style="font-size:15px;line-height:1.6;color:#63667a;margin:0 0 24px">${intro}</p>
${body}
</td></tr>
<tr><td style="border-top:1px solid #e4dac5;padding:20px 32px;text-align:center;font-size:12px;color:#63667a">
Questions? Just reply to this email.<br><a href="${escapeHtml(siteUrl)}" style="color:#85641a">${escapeHtml(siteUrl.replace(/^https?:\/\//, ''))}</a>
</td></tr></table></td></tr></table></body></html>`
}

function itemsTable(order: EmailOrder) {
  const rows = order.items.map((item) => `<tr>
<td style="padding:10px 0;border-bottom:1px solid #e4dac5;font-size:14px;color:#13205a">${escapeHtml(item.productName)}<br><span style="color:#63667a;font-size:12px">${escapeHtml(item.variantLabel)} × ${item.quantity}</span></td>
<td style="padding:10px 0;border-bottom:1px solid #e4dac5;font-size:14px;color:#13205a;text-align:right;white-space:nowrap">${inr(item.lineTotalMinor)}</td></tr>`).join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}
<tr><td style="padding:10px 0 2px;font-size:13px;color:#63667a">Subtotal</td><td style="padding:10px 0 2px;font-size:13px;text-align:right">${inr(order.subtotalMinor)}</td></tr>
${(order.offers ?? []).map((offer) => `<tr><td style="padding:2px 0;font-size:13px;color:#85641a">${escapeHtml(offer.name)}${offer.code ? ` (${escapeHtml(offer.code)})` : ''}</td><td style="padding:2px 0;font-size:13px;color:#85641a;text-align:right">−${inr(offer.amountMinor)}</td></tr>`).join('')}
<tr><td style="padding:2px 0;font-size:13px;color:#63667a">Delivery</td><td style="padding:2px 0;font-size:13px;text-align:right">${order.shippingMinor ? inr(order.shippingMinor) : 'Free'}</td></tr>
<tr><td style="padding:10px 0;font-size:16px;color:#13205a;border-top:1px solid #e4dac5"><strong>Total paid</strong></td><td style="padding:10px 0;font-size:16px;color:#13205a;text-align:right;border-top:1px solid #e4dac5"><strong>${inr(order.totalMinor)}</strong></td></tr></table>`
}

function addressBlock(order: EmailOrder) {
  return `<p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#85641a;margin:24px 0 6px">Delivering to</p>
<p style="font-size:14px;line-height:1.6;color:#13205a;margin:0">${addressLines(order).map(escapeHtml).join('<br>')}</p>`
}

const orderBadge = (orderNumber: string) =>
  `<p style="margin:0 0 20px"><span style="display:inline-block;background:#f3e8cc;color:#85641a;font-size:13px;padding:6px 12px;letter-spacing:1px">Order ${escapeHtml(orderNumber)}</span></p>`

const textItems = (order: EmailOrder) => order.items.map((item) => `- ${item.productName} (${item.variantLabel}) × ${item.quantity}: ${inr(item.lineTotalMinor)}`).join('\n')

export function orderConfirmationEmail(order: EmailOrder, siteUrl: string) {
  const firstName = order.fullName.split(' ')[0] || order.fullName
  return {
    subject: `Order confirmed: ${order.orderNumber}`,
    html: layout({
      preheader: `Thank you, ${firstName}. We are preparing your order.`,
      heading: 'Thank you for your order',
      intro: `Namaste ${escapeHtml(firstName)}, your payment was received and we are preparing your order. We will email you again with tracking details as soon as it ships.`,
      body: orderBadge(order.orderNumber) + itemsTable(order) + addressBlock(order),
      siteUrl,
    }),
    text: `Thank you for your order, ${firstName}.\n\nOrder ${order.orderNumber}\n${textItems(order)}\nTotal paid: ${inr(order.totalMinor)}\n\nDelivering to:\n${addressLines(order).join('\n')}\n\nWe will email you tracking details when it ships.\n${siteUrl}`,
  }
}

export function orderShippedEmail(order: EmailOrder, siteUrl: string) {
  const firstName = order.fullName.split(' ')[0] || order.fullName
  const tracking = `${order.courier ? `${escapeHtml(order.courier)} · ` : ''}Tracking number <strong style="font-family:monospace">${escapeHtml(order.trackingNumber ?? '')}</strong>`
  const button = order.trackingUrl
    ? `<p style="margin:20px 0 0"><a href="${escapeHtml(order.trackingUrl)}" style="display:inline-block;background:#13205a;color:#ffffff;text-decoration:none;font-size:13px;letter-spacing:2px;text-transform:uppercase;padding:14px 24px">Track your parcel</a></p>`
    : ''
  return {
    subject: `Your order ${order.orderNumber} is on its way`,
    html: layout({
      preheader: 'Your order has shipped.',
      heading: 'Your order is on its way',
      intro: `Good news, ${escapeHtml(firstName)}: your order has left our kohlu and is on its way to you.`,
      body: orderBadge(order.orderNumber) + `<p style="font-size:15px;color:#13205a;margin:0">${tracking}</p>${button}` + addressBlock(order),
      siteUrl,
    }),
    text: `Your order ${order.orderNumber} is on its way.\n\n${order.courier ? `${order.courier} · ` : ''}Tracking number: ${order.trackingNumber ?? ''}\n${order.trackingUrl ?? ''}\n\nDelivering to:\n${addressLines(order).join('\n')}\n${siteUrl}`,
  }
}

export function newOrderAlertEmail(order: EmailOrder, siteUrl: string) {
  const adminUrl = `${siteUrl}/admin/orders/${order.orderNumber}`
  return {
    subject: `New order ${order.orderNumber} · ${inr(order.totalMinor)}`,
    html: layout({
      preheader: `${order.fullName} paid ${inr(order.totalMinor)}.`,
      heading: 'New paid order',
      intro: `${escapeHtml(order.fullName)} (${escapeHtml(order.email)}, ${escapeHtml(order.phone)}) paid ${inr(order.totalMinor)}.${order.deliveryNote ? `<br><br><strong>Customer note:</strong> ${escapeHtml(order.deliveryNote)}` : ''}`,
      body: orderBadge(order.orderNumber) + itemsTable(order) + addressBlock(order)
        + `<p style="margin:24px 0 0"><a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#13205a;color:#ffffff;text-decoration:none;font-size:13px;letter-spacing:2px;text-transform:uppercase;padding:14px 24px">Open in admin</a></p>`,
      siteUrl,
    }),
    text: `New paid order ${order.orderNumber}: ${inr(order.totalMinor)}\n${order.fullName}, ${order.email}, ${order.phone}\n\n${textItems(order)}\n\n${addressLines(order).join('\n')}\n\n${adminUrl}`,
  }
}
