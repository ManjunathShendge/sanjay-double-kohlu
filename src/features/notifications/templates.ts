// Order email content: branded HTML with a plain-text twin. Every value from the
// order is escaped, since names and addresses are typed by customers.

export interface EmailOrder {
  orderNumber: string
  /** The order's secret key, so its links open on any device without signing in. */
  accessKey?: string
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
  /** Expected delivery date (YYYY-MM-DD), and the revised one while delayed. */
  expectedOn?: string | null
  revisedOn?: string | null
  deliveryPerson?: string | null
  deliveryPersonPhone?: string | null
  /** Cash on delivery, with the cash not yet collected. */
  cashDue?: boolean
}

const BRAND = 'Sanjay Kohlu Wale India Private Limited'

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

const deliveryDay = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
/** "Tuesday, 15 December" for a YYYY-MM-DD date. */
const longDate = (date: string) => deliveryDay.format(new Date(`${date}T00:00:00Z`))

const inr = (minor: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(minor / 100)

function addressLines(order: EmailOrder) {
  const a = order.address
  return [order.fullName, a.addressLine1, a.addressLine2, `${a.city}, ${a.state} ${a.postalCode}`, a.country, order.phone].filter(Boolean) as string[]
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

function itemsTable(order: EmailOrder) {
  const rows = order.items.map((item) => `<tr>
<td style="padding:10px 0;border-bottom:1px solid #e4dac5;font-size:14px;color:#13205a">${escapeHtml(item.productName)}<br><span style="color:#63667a;font-size:12px">${escapeHtml(item.variantLabel)} × ${item.quantity}</span></td>
<td style="padding:10px 0;border-bottom:1px solid #e4dac5;font-size:14px;color:#13205a;text-align:right;white-space:nowrap">${inr(item.lineTotalMinor)}</td></tr>`).join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}
<tr><td style="padding:10px 0 2px;font-size:13px;color:#63667a">Subtotal</td><td style="padding:10px 0 2px;font-size:13px;text-align:right">${inr(order.subtotalMinor)}</td></tr>
${(order.offers ?? []).map((offer) => `<tr><td style="padding:2px 0;font-size:13px;color:#85641a">${escapeHtml(offer.name)}${offer.code ? ` (${escapeHtml(offer.code)})` : ''}</td><td style="padding:2px 0;font-size:13px;color:#85641a;text-align:right">−${inr(offer.amountMinor)}</td></tr>`).join('')}
<tr><td style="padding:2px 0;font-size:13px;color:#63667a">Delivery</td><td style="padding:2px 0;font-size:13px;text-align:right">${order.shippingMinor ? inr(order.shippingMinor) : 'Free'}</td></tr>
<tr><td style="padding:10px 0;font-size:16px;color:#13205a;border-top:1px solid #e4dac5"><strong>${order.cashDue ? 'To pay on delivery' : 'Total paid'}</strong></td><td style="padding:10px 0;font-size:16px;color:#13205a;text-align:right;border-top:1px solid #e4dac5"><strong>${inr(order.totalMinor)}</strong></td></tr></table>`
}

function addressBlock(order: EmailOrder) {
  return `<p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#85641a;margin:24px 0 6px">Delivering to</p>
<p style="font-size:14px;line-height:1.6;color:#13205a;margin:0">${addressLines(order).map(escapeHtml).join('<br>')}</p>`
}

const orderBadge = (orderNumber: string) =>
  `<p style="margin:0 0 20px"><span style="display:inline-block;background:#f3e8cc;color:#85641a;font-size:13px;padding:6px 12px;letter-spacing:1px">Order ${escapeHtml(orderNumber)}</span></p>`

const button = (href: string, label: string) =>
  `<p style="margin:20px 0 0"><a href="${escapeHtml(href)}" style="display:inline-block;background:#13205a;color:#ffffff;text-decoration:none;font-size:13px;letter-spacing:2px;text-transform:uppercase;padding:14px 24px">${escapeHtml(label)}</a></p>`

const orderLink = (order: EmailOrder, siteUrl: string) =>
  `${siteUrl}/order-confirmation?order=${encodeURIComponent(order.orderNumber)}${order.accessKey ? `&key=${encodeURIComponent(order.accessKey)}` : ''}`

const firstNameOf = (order: EmailOrder) => order.fullName.split(' ')[0] || order.fullName

const textItems = (order: EmailOrder) => order.items.map((item) => `- ${item.productName} (${item.variantLabel}) × ${item.quantity}: ${inr(item.lineTotalMinor)}`).join('\n')

export function orderConfirmationEmail(order: EmailOrder, siteUrl: string) {
  const firstName = firstNameOf(order)
  const expected = order.expectedOn ? ` Expected delivery: <strong>${longDate(order.expectedOn)}</strong>.` : ''
  return {
    subject: `Order confirmed: ${order.orderNumber}`,
    html: layout({
      preheader: `Thank you, ${firstName}. We are preparing your order.`,
      heading: 'Thank you for your order',
      intro: `Namaste ${escapeHtml(firstName)}, ${order.cashDue ? `your cash on delivery order is confirmed and we are preparing it. Please keep <strong>${inr(order.totalMinor)}</strong> in cash ready for the delivery person.` : 'your payment was received and we are preparing your order.'}${expected} We will email you again when it is out for delivery.`,
      body: orderBadge(order.orderNumber) + itemsTable(order) + addressBlock(order) + button(orderLink(order, siteUrl), 'View your order') + nextSteps(),
      siteUrl,
    }),
    text: `Thank you for your order, ${firstName}.\n\nOrder ${order.orderNumber}\n${textItems(order)}\n${order.cashDue ? 'To pay in cash on delivery' : 'Total paid'}: ${inr(order.totalMinor)}\n${order.expectedOn ? `Expected delivery: ${longDate(order.expectedOn)}\n` : ''}\nDelivering to:\n${addressLines(order).join('\n')}\n\nView your order: ${orderLink(order, siteUrl)}\nWe will email you again when it is out for delivery.\n\nNeed help? Call or WhatsApp ${CONTACT.phone}, or reply to this email.\n${siteUrl}`,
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
      body: orderBadge(order.orderNumber) + itemsTable(order),
      siteUrl,
    }),
    text: `Your order ${order.orderNumber} has been delivered. Thank you for choosing us.\nIf anything is not right, just reply to this email.\n${siteUrl}`,
  }
}

export function newOrderAlertEmail(order: EmailOrder, siteUrl: string) {
  const adminUrl = `${siteUrl}/admin/orders/${order.orderNumber}`
  return {
    subject: `New order ${order.orderNumber} · ${inr(order.totalMinor)}${order.cashDue ? ' · COD' : ''}`,
    html: layout({
      preheader: order.cashDue ? `${order.fullName} ordered ${inr(order.totalMinor)}, cash on delivery.` : `${order.fullName} paid ${inr(order.totalMinor)}.`,
      heading: order.cashDue ? 'New cash on delivery order' : 'New paid order',
      intro: `${escapeHtml(order.fullName)} (${escapeHtml(order.email)}, ${escapeHtml(order.phone)}) ${order.cashDue ? `placed a cash on delivery order. Collect ${inr(order.totalMinor)} in cash at the door.` : `paid ${inr(order.totalMinor)}.`}${order.deliveryNote ? `<br><br><strong>Customer note:</strong> ${escapeHtml(order.deliveryNote)}` : ''}`,
      body: orderBadge(order.orderNumber) + itemsTable(order) + addressBlock(order)
        + button(adminUrl, 'Open in admin'),
      siteUrl,
      forOwner: true,
    }),
    text: `New ${order.cashDue ? 'cash on delivery' : 'paid'} order ${order.orderNumber}: ${inr(order.totalMinor)}\n${order.fullName}, ${order.email}, ${order.phone}\n\n${textItems(order)}\n\n${addressLines(order).join('\n')}\n\n${adminUrl}`,
  }
}
