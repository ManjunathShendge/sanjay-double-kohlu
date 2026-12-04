import { getCliClient } from 'sanity/cli'

import { apiVersion } from '../src/sanity/env'

/**
 * Starter policy pages and site settings so the store can go through Razorpay
 * review. The wording is a generic starting point written to match how this site
 * works; the client must review it (ideally with a lawyer) and replace the
 * placeholder contact details. Existing documents are never overwritten.
 */

const LEGAL_NAME = 'Sanjay Double Kohlu Brand India Pvt. Ltd.'
const STORE = 'Sanjay Double Kohlu Brand'
const PLACEHOLDER_EMAIL = 'support@example.com'
const PLACEHOLDER_PHONE = '+91 00000 00000'

let counter = 0
const k = () => `k${(counter++).toString(36)}${Math.random().toString(36).slice(2, 7)}`

type Span = string | { text: string; href: string } | { text: string; bold: true }

function block(style: 'normal' | 'h2' | 'h3', parts: Span[], listItem?: 'bullet') {
  const markDefs: Array<{ _type: 'link'; _key: string; href: string }> = []
  const children = parts.map((part) => {
    if (typeof part === 'string') return { _type: 'span', _key: k(), text: part, marks: [] }
    if ('href' in part) {
      const key = k()
      markDefs.push({ _type: 'link', _key: key, href: part.href })
      return { _type: 'span', _key: k(), text: part.text, marks: [key] }
    }
    return { _type: 'span', _key: k(), text: part.text, marks: ['strong'] }
  })
  return { _type: 'block', _key: k(), style, markDefs, children, ...(listItem ? { listItem, level: 1 } : {}) }
}
const h2 = (text: string) => block('h2', [text])
const p = (...parts: Span[]) => block('normal', parts)
const li = (...parts: Span[]) => block('normal', parts, 'bullet')
const contact = { text: 'Contact page', href: '/pages/contact' }

const policies = [
  {
    slug: 'shipping-policy',
    title: 'Shipping Policy',
    body: [
      p(`${STORE} ships orders to addresses within India. This policy explains how and when your order reaches you.`),
      h2('Order processing'),
      p('Orders are processed after payment is confirmed. We aim to pack and dispatch orders within 1 to 3 business days. Orders placed on Sundays or public holidays are processed on the next business day.'),
      h2('Delivery time'),
      p('Most orders are delivered within 3 to 7 business days of dispatch, depending on your location. Remote areas may take longer. Delivery times are estimates provided by our courier partners and are not guaranteed.'),
      h2('Shipping charges'),
      p('Any shipping charge is shown at checkout before you pay. The amount shown at checkout is the amount you pay.'),
      h2('Packaging'),
      p('Oils and ghee are packed in sealed, food-grade containers and cushioned to prevent leaks and breakage in transit.'),
      h2('Tracking and delivery problems'),
      li('Once your order is dispatched, we will share tracking details where available.'),
      li('Please check the package when it arrives. If it is damaged, leaking or tampered with, take photos and tell us within 48 hours of delivery.'),
      li('If a delivery fails because the address or phone number was incorrect, or nobody was available to receive it, re-delivery may incur additional charges.'),
      h2('Contact'),
      p('For any question about a shipment, reach us through our ', contact, ' and include your order number (it starts with SDK-).'),
    ],
  },
  {
    slug: 'refund-policy',
    title: 'Refund & Cancellation Policy',
    body: [
      p(`Because our products are food items, we cannot accept returns of opened or used products. We will always put things right when an order arrives damaged, leaking, incorrect or incomplete.`),
      h2('Cancellations'),
      li('You can cancel an order before it is dispatched. Contact us with your order number and we will cancel it and issue a full refund.'),
      li('Once an order has been dispatched, it cannot be cancelled.'),
      li('We may cancel an order if a product is unavailable or a pricing error occurs. You will receive a full refund in that case.'),
      h2('Damaged, leaking or incorrect items'),
      p('If your order arrives damaged, leaking, incorrect or with items missing, tell us within 48 hours of delivery through our ', contact, '. Please include your order number and clear photos of the product, the packaging and the shipping label.'),
      p('After reviewing your request, we will send a replacement or issue a refund for the affected items.'),
      h2('Items we cannot accept back'),
      li('Products that have been opened, used or partly consumed, unless they were faulty on arrival.'),
      li('Products reported more than 48 hours after delivery.'),
      li('Products damaged through improper storage after delivery.'),
      h2('Refunds'),
      p('Approved refunds are made to the original payment method through Razorpay. Refunds are usually processed within 5 to 7 business days of approval; your bank may take a few more days to show the amount.'),
      h2('Contact'),
      p('For cancellations, refunds or replacements, reach us through our ', contact, ' with your order number.'),
    ],
  },
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    body: [
      p(`This policy explains how ${LEGAL_NAME} ("${STORE}", "we") collects and uses your personal information when you use this website. We collect only what we need to run the store and fulfil your orders.`),
      h2('Information we collect'),
      li({ text: 'Order details:', bold: true }, ' your name, email address, phone number, delivery address, delivery notes and the products you buy.'),
      li({ text: 'Account details:', bold: true }, ' if you sign in with Google, we receive your name and email address from Google. We do not receive your Google password.'),
      li({ text: 'Messages:', bold: true }, ' the name, email, phone number and message you send through our contact form.'),
      li({ text: 'Payment details:', bold: true }, ' payments are processed by Razorpay. Your card, UPI and bank details are entered with Razorpay and are never sent to or stored by us. We receive only a payment reference and status.'),
      h2('How we use your information'),
      li('To process, deliver and support your orders, including sending order updates.'),
      li('To reply to your messages and enquiries.'),
      li('To prevent fraud and misuse of the website.'),
      li('To meet our legal, tax and accounting obligations.'),
      p('We do not sell your personal information. We do not send marketing messages unless you ask us to.'),
      h2('Cookies'),
      p('We use a small number of essential cookies: one to keep your shopping cart, one so you can view the confirmation of orders you placed, and session cookies to keep you signed in. We do not use advertising or analytics cookies.'),
      h2('Who we share information with'),
      p('We share information only with service providers that help us run the store, and only as needed: Razorpay (payments), Supabase (secure database and sign-in), Sanity (website content), our website hosting provider, and courier partners (delivery). We may also disclose information when required by law.'),
      h2('How long we keep information'),
      p('We keep order records for as long as required by tax and accounting law. Contact messages are kept for as long as needed to answer them. You can ask us to delete information we are not legally required to keep.'),
      h2('Your rights'),
      p('You can ask to access, correct or delete your personal information, or withdraw consent, by writing to us through our ', contact, '. We will respond within a reasonable time and as required by applicable Indian law.'),
      h2('Grievance officer'),
      p(`Questions or complaints about this policy can be sent to our grievance officer through our `, contact, ` or at ${PLACEHOLDER_EMAIL}.`),
      h2('Changes to this policy'),
      p('We may update this policy from time to time. The date at the top of this page shows when it was last changed.'),
    ],
  },
  {
    slug: 'terms-of-service',
    title: 'Terms of Service',
    body: [
      p(`These terms apply to your use of this website and to purchases from ${LEGAL_NAME} ("${STORE}", "we"). By placing an order, you agree to these terms.`),
      h2('Products and information'),
      p('We describe our products as accurately as we can. Product photos are for illustration; packaging may vary. Always read the label on the product for ingredients, intended use and storage instructions. Products marked for external use must not be consumed.'),
      h2('Prices and payment'),
      li('All prices are in Indian Rupees and include applicable taxes unless stated otherwise.'),
      li('The total, including any shipping charge, is shown at checkout before you pay.'),
      li('Payments are processed securely by Razorpay. An order is confirmed only after payment succeeds.'),
      li('We may correct pricing or listing errors. If an error affects your order, we will contact you and offer a full refund.'),
      h2('Orders'),
      p('We may decline or cancel an order, for example if a product is out of stock, a pricing error occurs, or we suspect fraud. If we cancel a paid order, you will receive a full refund.'),
      h2('Shipping, cancellations and refunds'),
      p('Delivery is covered by our ', { text: 'Shipping Policy', href: '/policies/shipping-policy' }, '. Cancellations and refunds are covered by our ', { text: 'Refund & Cancellation Policy', href: '/policies/refund-policy' }, '.'),
      h2('Accounts'),
      p('You can shop as a guest or sign in with Google. You are responsible for activity on your account and should keep access to it secure.'),
      h2('Acceptable use'),
      p('Do not misuse the website, attempt to interfere with its operation, or use it for any unlawful purpose.'),
      h2('Intellectual property'),
      p(`The content of this website, including text, logos and design, belongs to ${STORE} or its licensors and may not be copied without permission.`),
      h2('Liability'),
      p('To the extent permitted by law, our liability for any order is limited to the amount you paid for it. Nothing in these terms limits rights you have under applicable consumer protection law.'),
      h2('Governing law'),
      p('These terms are governed by the laws of India. Disputes are subject to the jurisdiction of the competent courts in India.'),
      h2('Contact'),
      p('Questions about these terms can be sent through our ', contact, '.'),
    ],
  },
]

const siteSettings = {
  _id: 'siteSettings',
  _type: 'siteSettings',
  storeName: STORE,
  announcement: 'Kachi ghani oils, pressed the traditional way',
  supportEmail: PLACEHOLDER_EMAIL,
  salesEmail: PLACEHOLDER_EMAIL,
  phoneNumbers: [PLACEHOLDER_PHONE],
  address: `${LEGAL_NAME}\nAddress to be confirmed`,
  socialLinks: [
    { _type: 'object', _key: k(), platform: 'Instagram', url: 'https://www.instagram.com/' },
    { _type: 'object', _key: k(), platform: 'Facebook', url: 'https://www.facebook.com/' },
    { _type: 'object', _key: k(), platform: 'YouTube', url: 'https://www.youtube.com/' },
  ],
}

async function main() {
  const apply = process.argv.includes('--apply')
  const client = getCliClient({ apiVersion }).withConfig({ useCdn: false, perspective: 'raw' })
  if (!client.config().token) throw new Error('Run npm exec -- sanity login, then retry.')

  const ids = [...policies.map((page) => `policy-${page.slug}`), 'siteSettings']
  const existing = new Set(await client.fetch<string[]>('*[_id in $ids]._id', { ids }))
  const slugTaken = await client.fetch<string[]>(
    '*[_type == "page" && slug.current in $slugs && !(_id in $ids)].slug.current',
    { slugs: policies.map((page) => page.slug), ids },
  )
  if (slugTaken.length) throw new Error(`Pages with these slugs already exist: ${slugTaken.join(', ')}`)

  const toCreate = ids.filter((id) => !existing.has(id))
  console.log(`${apply ? 'Creating' : 'Dry run'}: ${toCreate.length ? toCreate.join(', ') : 'nothing'}${existing.size ? ` (kept existing: ${[...existing].join(', ')})` : ''}`)
  if (!apply || !toCreate.length) return

  let transaction = client.transaction()
  for (const page of policies) {
    transaction = transaction.createIfNotExists({
      _id: `policy-${page.slug}`,
      _type: 'page',
      title: page.title,
      slug: { _type: 'slug', current: page.slug },
      kind: 'policy',
      body: page.body,
    })
  }
  transaction = transaction.createIfNotExists(siteSettings)
  await transaction.commit()
  console.log('Published. Edit them in Studio: Pages, and Site settings.')
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Store pages seed failed.')
  process.exitCode = 1
})
