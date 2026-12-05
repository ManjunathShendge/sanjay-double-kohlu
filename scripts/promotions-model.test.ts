import assert from 'node:assert/strict'

import { EMPTY_SCOPE, checkPromotion, quotePromotions, validatePromotion, type Promotion, type PromotionLine } from '../src/features/promotions/model'

const now = new Date('2026-12-10T12:00:00Z')
const offer = (overrides: Partial<Promotion>): Promotion => ({
  id: 'p1', name: 'Offer', code: null, type: 'percentage', status: 'active',
  percentOff: 10, amountOffMinor: null, buyQuantity: null, getQuantity: null,
  scope: EMPTY_SCOPE, minSpendMinor: 0, minQuantity: 0, maxDiscountMinor: null,
  startsAt: null, endsAt: null, stackable: false, usageLimit: null, perCustomerLimit: null,
  ...overrides,
})
const line = (sku: string, unitPrice: number, quantity: number, more: Partial<PromotionLine> = {}): PromotionLine => ({
  sku, quantity, unitPriceMinor: unitPrice * 100, productId: `product-${sku}`, collectionIds: ['oils'], packSize: '1 L', ...more,
})
const quote = (promotions: Promotion[], lines: PromotionLine[], couponCode?: string, shippingMinor = 0) =>
  quotePromotions({ lines, shippingMinor, promotions, couponCode, now })

// Percentage off the whole cart, rounded down to whole rupees.
const cart = [line('MUS-1L', 249, 2), line('GHEE-500', 399, 1, { collectionIds: ['ghee'], packSize: '500 ml' })]
assert.equal(quote([offer({})], cart).itemDiscountMinor, 8_900, '10% of ₹897 is ₹89.70, rounded down to ₹89')

// Exact minimum-spend boundary: equal qualifies, one rupee short does not.
const minSpend = offer({ code: 'SAVE100', type: 'fixed', amountOffMinor: 10_000, minSpendMinor: 89_700 })
assert.equal(quote([minSpend], cart, 'save100').itemDiscountMinor, 10_000, 'codes are case-insensitive; spend equals the minimum')
const short = quote([minSpend], [line('MUS-1L', 249, 2), line('GHEE-500', 398, 1)], 'SAVE100')
assert.equal(short.itemDiscountMinor, 0)
assert.equal(short.couponError, 'Add ₹1 more of eligible items to use this offer.')

// Only eligible items count toward the spend and receive the discount.
const oilsOnly = offer({ code: 'OILS20', percentOff: 20, minSpendMinor: 50_000, scope: { ...EMPTY_SCOPE, collectionIds: ['oils'] } })
assert.match(quote([oilsOnly], cart, 'OILS20').couponError ?? '', /Add ₹2 more/, 'ghee does not count toward an oils-only minimum')
const mixed = [line('MUS-1L', 249, 2), line('MUS-5L', 1_100, 1, { packSize: '5 L' }), line('GHEE-500', 399, 1, { collectionIds: ['ghee'], packSize: '500 ml' })]
const excluded = offer({ code: 'OILS20', percentOff: 20, scope: { ...EMPTY_SCOPE, collectionIds: ['oils'], excludedProductIds: ['product-MUS-5L'] } })
assert.equal(quote([excluded], mixed, 'OILS20').itemDiscountMinor, 9_900, '20% of the two 1 L bottles only (₹498)')

// A pack-size offer applies only to that size, and says so when nothing matches.
const oneLitre = offer({ code: 'LITRE', percentOff: 50, scope: { ...EMPTY_SCOPE, packSizes: ['1 L'] } })
assert.equal(quote([oneLitre], mixed, 'LITRE').itemDiscountMinor, 24_900, 'half of the 1 L bottles, not the 5 L tin')
assert.equal(quote([oneLitre], [line('MUS-5L', 1_100, 1, { packSize: '5 L' })], 'LITRE').couponError, 'This offer applies only to 1 L packs.')

// Fixed amounts and caps never exceed what the eligible items cost.
assert.equal(quote([offer({ type: 'fixed', amountOffMinor: 100_000 })], [line('MUS-1L', 249, 1)]).itemDiscountMinor, 24_900)
assert.equal(quote([offer({ percentOff: 50, maxDiscountMinor: 15_000 })], cart).itemDiscountMinor, 15_000)

// Buy 2 get 1 free: the cheapest unit in each group of three is free.
const bogo = offer({ type: 'buy_x_get_y', percentOff: 100, buyQuantity: 2, getQuantity: 1 })
assert.equal(quote([bogo], [line('A', 300, 2), line('B', 200, 2)]).itemDiscountMinor, 20_000, 'four units make one group; a ₹200 unit is free')
assert.equal(checkPromotion(bogo, [line('A', 300, 2)], now).ok, false, 'needs three eligible units')

// Free shipping takes off the shipping charge, and explains when there is none.
assert.equal(quote([offer({ code: 'SHIP', type: 'free_shipping' })], cart, 'SHIP', 5_000).shippingDiscountMinor, 5_000)
assert.equal(quote([offer({ code: 'SHIP', type: 'free_shipping' })], cart, 'SHIP', 0).couponError, 'Shipping is already free on this order.')

// Offers that cannot be combined: the best single saving wins, and the coupon explains itself.
const auto15 = offer({ id: 'auto', name: 'Winter sale', percentOff: 15 })
const coupon5 = offer({ id: 'coupon', code: 'FIVE', percentOff: 5 })
const best = quote([auto15, coupon5], cart, 'FIVE')
assert.deepEqual(best.deductions.map((d) => d.promotionId), ['auto'])
assert.equal(best.couponError, 'Your cart already has a better offer, so this code was not used.')
assert.deepEqual(quote([offer({ id: 'auto', percentOff: 5 }), offer({ id: 'coupon', code: 'TEN', percentOff: 10 })], cart, 'TEN').deductions.map((d) => d.promotionId), ['coupon'])

// Stackable offers apply in a fixed order: percentage before fixed, each on what is left.
const stackedPercent = offer({ id: 'b', name: '10% off', stackable: true })
const stackedFixed = offer({ id: 'a', name: '₹100 off', code: 'HUNDRED', type: 'fixed', amountOffMinor: 10_000, stackable: true })
const stacked = quote([stackedFixed, stackedPercent], cart, 'HUNDRED')
assert.deepEqual(stacked.deductions.map((d) => [d.name, d.amountMinor]), [['10% off', 8_900], ['₹100 off', 10_000]])
assert.equal(stacked.itemDiscountMinor, 18_900)
// A stackable pair still loses to a bigger offer that cannot be combined.
assert.deepEqual(quote([stackedFixed, stackedPercent, offer({ id: 'big', percentOff: 40 })], cart, 'HUNDRED').deductions.map((d) => d.promotionId), ['big'])

// Status and schedule, including an offer that ends while the shopper is checking out.
const ending = offer({ code: 'LASTCALL', endsAt: '2026-12-10T12:00:00Z' })
assert.match(quote([ending], cart, 'LASTCALL').couponError ?? '', /^This offer ended on 10 Dec 2026/)
assert.equal(quotePromotions({ lines: cart, shippingMinor: 0, promotions: [ending], couponCode: 'LASTCALL', now: new Date('2026-12-10T11:59:59Z') }).itemDiscountMinor, 8_900)
assert.match(quote([offer({ code: 'SOON', startsAt: '2026-12-20T00:00:00Z' })], cart, 'SOON').couponError ?? '', /^This offer starts on/)
assert.equal(quote([offer({ code: 'HELD', status: 'paused' })], cart, 'HELD').couponError, 'This offer is paused right now.')
assert.equal(quote([offer({ code: 'OLD', status: 'archived' })], cart, 'OLD').couponError, 'This code is not valid.')
assert.equal(quote([], cart, 'NOPE').couponError, 'This code is not valid.')
assert.equal(quote([offer({ status: 'draft' })], cart).deductions.length, 0, 'drafts never apply')

// Staff validation.
assert.deepEqual(validatePromotion(offer({ code: 'DIWALI-10' })), {})
assert.ok(validatePromotion(offer({ code: 'ab' })).code)
assert.ok(validatePromotion(offer({ percentOff: 120 })).value)
assert.ok(validatePromotion(offer({ type: 'fixed', amountOffMinor: 50_000, minSpendMinor: 30_000 })).value, 'discount above the minimum spend')
assert.ok(validatePromotion(offer({ startsAt: '2026-12-10T00:00:00Z', endsAt: '2026-12-09T00:00:00Z' })).endsAt)
assert.ok(validatePromotion(offer({ usageLimit: 5, perCustomerLimit: 6 })).perCustomerLimit)
assert.ok(validatePromotion(offer({ scope: { ...EMPTY_SCOPE, productIds: ['x'], excludedProductIds: ['x'] } })).scope)
assert.ok(validatePromotion(offer({ type: 'buy_x_get_y', percentOff: 100, buyQuantity: 0, getQuantity: 1 })).buyQuantity)

console.log('Promotion model tests passed.')
