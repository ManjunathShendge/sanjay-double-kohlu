import { getCliClient } from 'sanity/cli'

import { apiVersion } from '../src/sanity/env'

/**
 * Policy pages and starter site settings. The policies follow the Consumer Protection
 * (E-Commerce) Rules 2020, the DPDP Act 2023 and Rules 2025, FSSAI's e-commerce shelf-life
 * rule and Razorpay's review checklist, and describe how this store actually works. The
 * client must approve them (ideally with a lawyer) before launch.
 *
 * With --apply, the four policy pages are replaced with this text; site settings are only
 * created if missing, so the client's own contact details are never overwritten.
 */

const LEGAL_NAME = 'Sanjay Kohlu Wale India Private Limited'
const STORE = 'Sanjay Kohlu Wale India Private Limited'
const PLACEHOLDER_EMAIL = 'support@example.com'
const PLACEHOLDER_PHONE = '+91 00000 00000'
// Shown in the policies. Update these and re-run the script if they change.
const SUPPORT_EMAIL = 'sanjaykolhuwaleindiapvtltd@gmail.com'
const SUPPORT_PHONE = '+91 80767 53352'
const REGISTERED_OFFICE = '4/1750, Mahabir Block, Bhola Nath Nagar, Shahdara, Delhi-110032'
const GRIEVANCE_OFFICER = 'To be confirmed'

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
const shippingLink = { text: 'Shipping Policy', href: '/policies/shipping-policy' }
const refundLink = { text: 'Refund & Cancellation Policy', href: '/policies/refund-policy' }
const privacyLink = { text: 'Privacy Policy', href: '/policies/privacy-policy' }
const deleteLink = { text: 'Delete your account', href: '/pages/delete-account' }
const locationsLink = { text: 'Our Locations', href: '/pages/locations' }
const email = { text: SUPPORT_EMAIL, href: `mailto:${SUPPORT_EMAIL}` }

// Required by the Consumer Protection (E-Commerce) Rules, 2020 and the DPDP Act, 2023.
const grievance = [
  h2('Grievance officer'),
  p('If you have a complaint, please contact our Grievance Officer:'),
  li({ text: 'Name: ', bold: true }, GRIEVANCE_OFFICER),
  li({ text: 'Company: ', bold: true }, LEGAL_NAME),
  li({ text: 'Email: ', bold: true }, email),
  li({ text: 'Phone: ', bold: true }, SUPPORT_PHONE, ' (10 AM to 7 PM)'),
  li({ text: 'Address: ', bold: true }, REGISTERED_OFFICE),
  p('We acknowledge every complaint within 48 hours and resolve it within one month of receiving it. If you are not satisfied, you can contact the National Consumer Helpline on 1915 or at consumerhelpline.gov.in.'),
]

const policies = [
  {
    slug: 'shipping-policy',
    title: 'Shipping Policy',
    body: [
      p(`${STORE} delivers from Delhi. This policy explains how and when your order reaches you. It applies to orders placed on our website and in our app.`),
      h2('Where we deliver'),
      p('We deliver to selected areas, and we are adding more. Enter your pincode on any product page to check delivery to your area. If we cannot deliver to your pincode, you will see this before you pay.'),
      h2('Delivery charges'),
      p('Delivery is currently free on all orders. If a delivery charge ever applies, it will be shown clearly in your cart and at checkout before you pay.'),
      h2('Free home delivery in Shahdara'),
      p('Customers near our Shahdara delivery point at 4/1932 Mahavir Block, Gali No. 3, Main Pandav Road, Shahdara, Delhi-110032 can get free home delivery from that location. See ', locationsLink, ' or call us to arrange it.'),
      h2('When we dispatch'),
      p('We start preparing your order as soon as your payment is confirmed, and dispatch it within 1 to 3 business days. Orders placed on Sundays or public holidays are processed on the next business day.'),
      h2('How long delivery takes'),
      p('After dispatch, delivery usually takes:'),
      li({ text: 'Delhi NCR: ', bold: true }, '1 to 3 business days'),
      li({ text: 'Metro cities: ', bold: true }, '3 to 5 business days'),
      li({ text: 'Other areas we serve: ', bold: true }, '5 to 8 business days. Remote areas may take longer.'),
      p('These are estimates. Weather, local restrictions, courier delays or festivals can occasionally slow delivery down. We will keep you informed if your order is delayed.'),
      h2('Tracking your order'),
      p('When your order is dispatched we email you the courier name and tracking number. You can also follow your order under My orders on the website or in the Orders section of our app.'),
      h2('Freshness on delivery'),
      p('Every product reaches you with at least 30% of its shelf life remaining, or at least 45 days before its expiry date, as required by FSSAI. If a product arrives with less, you are entitled to a replacement or refund under our ', refundLink, '.'),
      h2('Packaging and inspection'),
      p('Oils and ghee are packed sealed and protected against leaks. Please check your parcel when it arrives. If the box is visibly damaged or leaking, you may refuse it or note the damage with the courier, and tell us within 48 hours of delivery so we can put it right.'),
      h2('If delivery fails'),
      p('Please make sure your address, pincode and phone number are correct. If the courier cannot deliver after repeated attempts and the parcel comes back to us, we will contact you to arrange redelivery or a refund.'),
      h2('Bulk and wholesale orders'),
      p('Delivery timelines for bulk, wholesale and gifting orders are agreed with you when you place the order. Contact us through our ', contact, ' for a quote.'),
      h2('Questions'),
      p('For any question about your delivery, contact us through our ', contact, ' or at ', email, ' with your order number (it starts with SDK-).'),
    ],
  },
  {
    slug: 'refund-policy',
    title: 'Refund & Cancellation Policy',
    body: [
      p('Our oils and ghee are food products. For your safety and that of other customers, we cannot take back products that have been opened, used or tampered with. But if anything is wrong with your order, we will always put it right.'),
      h2('Cancelling an order'),
      li({ text: 'Before dispatch: ', bold: true }, 'you can cancel at any time. Contact us with your order number and we will refund the full amount.'),
      li({ text: 'After dispatch: ', bold: true }, 'the order can no longer be cancelled. You may refuse the delivery, and we will refund you once the unopened parcel is returned to us.'),
      li({ text: 'Unfinished payments: ', bold: true }, 'if a payment is not completed, the order is cancelled automatically after 30 minutes and no money is taken. If money was debited but your order does not show as paid, contact us with the payment reference and we will confirm your order or refund you in full.'),
      li({ text: 'Cancellations by us: ', bold: true }, 'we may cancel an order if a product is out of stock, a price was shown in error, we cannot deliver to your address, or we suspect fraud. You will receive a full refund.'),
      h2('When you can get a replacement or refund'),
      li('The product arrived damaged or leaking.'),
      li('You received the wrong product or pack size.'),
      li('An item is missing from your order.'),
      li('The product is past its expiry date, or arrived with less than the minimum shelf life described in our ', shippingLink, '.'),
      li('You notice a quality problem when you first open the product, such as an unusual smell, taste or foreign matter.'),
      h2('When we cannot accept a return'),
      li('Opened or used products that have no quality problem, or a change of mind.'),
      li('Products damaged after delivery, for example by incorrect storage.'),
      li('Free gifts and promotional items.'),
      li('Problems reported after the time limits below.'),
      h2('How to report a problem'),
      p('Contact us through our ', contact, ', at ', email, ' or on WhatsApp:'),
      li('within 48 hours of delivery for damaged, leaking, wrong or missing items;'),
      li('within 7 days of delivery for a quality problem, keeping the product and its packaging.'),
      p('Please share your order number and clear photos of the product, its label and the packaging. An unboxing video helps us resolve damage claims faster. We acknowledge your request within 48 hours and aim to resolve it within 7 business days.'),
      h2('Refunds'),
      li('Approved refunds are made to your original payment method through Razorpay. We do not offer cash refunds.'),
      li('We start the refund within 2 business days of approving it. Your bank then usually takes 5 to 7 business days to credit it; card refunds can take up to 10 business days.'),
      li('If you used a coupon or offer, the refund is the amount you actually paid. For part of an order, the discount is shared across the items in proportion to their price.'),
      h2('Replacements'),
      p('Where possible, we send a replacement at no extra cost. If the product is out of stock, we refund it instead.'),
      h2('Bulk and wholesale orders'),
      p('Cancellation and refund terms for bulk, wholesale and gifting orders are agreed when the order is placed.'),
      ...grievance,
    ],
  },
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    body: [
      p(`This policy explains how ${LEGAL_NAME} ("we", "us") collects, uses and protects your personal data when you use our website or our mobile app. We are the Data Fiduciary for this data under the Digital Personal Data Protection Act, 2023.`),
      h2('In short'),
      li('We collect only what we need to run the store and deliver your orders.'),
      li('We never sell your personal data, and we do not use advertising or tracking cookies.'),
      li('Your card and UPI details go to Razorpay, never to us.'),
      li('You can see, correct or delete your data at any time.'),
      h2('What we collect'),
      li({ text: 'Order details: ', bold: true }, 'your name, email address, phone number, delivery address, delivery notes and the products you buy.'),
      li({ text: 'Account details: ', bold: true }, 'if you create an account, your name, email address and password. Your password is stored encrypted and we cannot see it. If you sign in with Google, we receive your name and email address from Google, never your Google password.'),
      li({ text: 'Saved details: ', bold: true }, 'delivery addresses you save, your wishlist and whether you want to receive offers.'),
      li({ text: 'Reviews: ', bold: true }, 'the rating and text of reviews you write, published with your name on the product page.'),
      li({ text: 'Messages: ', bold: true }, 'what you send us through our contact form, by email, on WhatsApp or by phone.'),
      li({ text: 'Payment information: ', bold: true }, 'payments are handled by Razorpay. We receive only a payment reference and status, never your card, UPI or bank details.'),
      li({ text: 'Technical information: ', bold: true }, 'device and browser type, and error details when something goes wrong, so we can fix problems.'),
      h2('Why we use it'),
      li('To process, pack, deliver and support your orders, and to send order updates.'),
      li('To provide your account, saved addresses, wishlist and order history.'),
      li('To publish your product reviews.'),
      li('To answer your questions and enquiries.'),
      li('To send offers and product news, only if you choose to receive them. You can turn this off at any time in your account settings.'),
      li('To keep our website and app secure and prevent fraud.'),
      li('To meet our legal, tax and accounting obligations.'),
      p('We process your data because you have given consent or because it is needed to fulfil your order, and where the law requires it.'),
      h2('Cookies and storage on your device'),
      p('We use only essential cookies: one keeps your shopping cart (30 days), one lets you view the confirmation of orders you placed (30 days), and session cookies keep you signed in. Our app stores your sign-in session in your phone\'s secure storage, and your recently viewed products and searches only on your phone. We do not use advertising, analytics or tracking cookies.'),
      h2('Who we share it with'),
      p('We share personal data only with service providers that help us run the store, only as much as they need, and under agreements that require them to protect it:'),
      li('Razorpay, for payments'),
      li('Supabase, for our secure database and sign-in'),
      li('Google and Firebase, if you sign in with Google'),
      li('Netlify, which hosts our website'),
      li('Resend, which sends our order emails'),
      li('Sentry, which records technical errors'),
      li('Courier partners, who deliver your order'),
      p('Some of these providers store data on servers outside India, as Indian law permits. We may also share data with government authorities when the law requires it.'),
      h2('How long we keep it'),
      li('Account details, saved addresses, wishlist and reviews: until you delete your account.'),
      li('Orders and invoices: for as long as tax and company law requires, currently up to 8 years. After you delete your account, these records are no longer linked to it.'),
      li('Messages and enquiries: up to 2 years after our last reply.'),
      li('Technical error logs: up to 90 days.'),
      h2('How we protect it'),
      p('Our website and app use encrypted connections (HTTPS). Access to customer data is restricted to the people who need it to serve you, passwords are stored encrypted, and payments are processed by Razorpay, which is PCI-DSS certified.'),
      h2('Your rights'),
      p('Under the Digital Personal Data Protection Act, 2023, you can:'),
      li('ask for a summary of the personal data we hold about you and how we use it;'),
      li('correct or update your details (you can edit most of them in your account);'),
      li('delete your account and personal data. See ', deleteLink, ' for how;'),
      li('withdraw your consent, for example to offers and product news, at any time;'),
      li('nominate someone to exercise these rights for you in case of death or incapacity;'),
      li('raise a complaint with our Grievance Officer and, if you are not satisfied with our reply, with the Data Protection Board of India.'),
      p('To use any of these rights, email ', email, '. We may ask you to confirm your identity first, and we reply within 30 days.'),
      h2('Children'),
      p('Our store is meant for adults. We do not knowingly collect personal data from anyone under 18. A parent or guardian should place orders for children.'),
      h2('Changes to this policy'),
      p('We may update this policy, for example when we add new features or the law changes. The date at the top of this page shows when it was last changed. If the changes are significant, we will tell you by email or in the app.'),
      ...grievance,
    ],
  },
  {
    slug: 'terms-of-service',
    title: 'Terms of Service',
    body: [
      p(`These terms apply when you use our website or our mobile app, or buy from ${LEGAL_NAME} ("we", "us"). By using our website or app, or by placing an order, you agree to these terms. Please also read our `, privacyLink, ', ', shippingLink, ' and ', refundLink, ', which form part of these terms.'),
      h2('About us'),
      p(`${LEGAL_NAME} is a company registered in India with its registered office at ${REGISTERED_OFFICE}. You can reach us at `, email, ` or ${SUPPORT_PHONE}.`),
      h2('Who can buy'),
      p('You must be at least 18 years old, or buy with the involvement of a parent or guardian, and have a delivery address in India.'),
      h2('Your account'),
      p('You can shop as a guest or create an account with your email address or Google. Keep your login details private; you are responsible for activity on your account. Please keep your details accurate. You can delete your account at any time (see ', deleteLink, '). We may suspend an account that is used to misuse our store or break these terms.'),
      h2('Our products'),
      li('Our oils and ghee are natural products. Colour, aroma and texture can vary slightly from batch to batch.'),
      li('Product photos are for illustration. The label on the product you receive is the authoritative source for ingredients, nutrition, use and storage information.'),
      li('Our products are foods and personal care oils, not medicines. Hair, massage and lamp oils are for external use only. If you have allergies or a medical condition, please check the label and consult a doctor before use.'),
      h2('Prices and payment'),
      li('Prices are in Indian Rupees and include GST. We never charge more than the MRP printed on the product.'),
      li('Delivery charges, if any, are shown before you pay.'),
      li('Payment is made online through Razorpay by UPI, debit or credit card, net banking or wallet, or in cash on delivery for orders up to ₹5,000. For cash on delivery, please pay the delivery person the exact order total.'),
      li('Prices can change. The price shown when you pay is the price you pay.'),
      h2('Orders'),
      p('Your order is confirmed when your payment succeeds, or straight away for cash on delivery, and we send you an order confirmation. If payment is not completed within 30 minutes, the order is cancelled automatically. We may limit quantities, and we may cancel an order if a product is unavailable, a price was shown in error, or we suspect fraud. In that case we refund you in full.'),
      h2('Offers and coupons'),
      p('Each offer has its own conditions, shown with the offer. Unless stated otherwise, only one coupon can be used per order, coupons have no cash value, and offers can end at any time. We may cancel orders that misuse coupons.'),
      h2('Delivery, cancellations and refunds'),
      p('Delivery is covered by our ', shippingLink, ' and cancellations, returns and refunds by our ', refundLink, '.'),
      h2('Reviews'),
      p('You can review products you have bought with your account. Reviews must be honest and about the product, and must not contain abusive, misleading or unlawful content or other people\'s personal details. By posting a review, you allow us to display it with your name on our website and app. We may remove reviews that break these rules.'),
      h2('Using our website and app'),
      p('Please do not misuse our website or app, interfere with how they work, try to access other people\'s data, or use them for any unlawful purpose.'),
      h2('Intellectual property'),
      p(`The ${STORE} name and logo, and the content of our website and app, including text, photos and design, belong to us or our licensors. Please do not copy or use them without our permission.`),
      h2('Other services'),
      p('Payments are processed by Razorpay and Google sign-in is provided by Google. Their own terms apply when you use them.'),
      h2('Our responsibility'),
      p('We take care to describe our products accurately and deliver them safely. To the extent the law allows, our liability for any order is limited to the amount you paid for it, and we are not liable for indirect losses. Nothing in these terms limits your rights under the Consumer Protection Act, 2019, or any liability that cannot be limited by law.'),
      h2('Events beyond our control'),
      p('We are not responsible for delays or failures caused by events outside our reasonable control, such as natural disasters, strikes, courier disruptions or government restrictions.'),
      h2('Law and disputes'),
      p('These terms are governed by the laws of India. Courts in Delhi have jurisdiction, without affecting your right to approach a Consumer Commission under the Consumer Protection Act, 2019.'),
      ...grievance,
      h2('Changes to these terms'),
      p('We may update these terms from time to time. The date at the top of this page shows when they were last changed. The terms in force when you place an order apply to that order.'),
    ],
  },
]

const siteSettings = {
  _id: 'siteSettings',
  _type: 'siteSettings',
  storeName: STORE,
  announcement: 'शुद्ध तेल और देसी घी',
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

  console.log(`${apply ? 'Publishing' : 'Dry run, would publish'}: ${policies.map((page) => page.title).join(', ')}${existing.has('siteSettings') ? ' (site settings kept)' : ' and starter site settings'}`)
  if (!apply) return

  let transaction = client.transaction()
  for (const page of policies) {
    transaction = transaction.createOrReplace({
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
