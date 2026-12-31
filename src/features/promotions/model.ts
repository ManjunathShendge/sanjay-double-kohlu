import type { CatalogProduct, CatalogVariant } from '@/features/catalog/model'
import { formatINRMinor } from '@/lib/utils/format'

// Offers and coupon codes. Everything here is pure, so the admin preview, the cart and
// the checkout all price an order with exactly the same rules. The server stays the
// authority: it recalculates with fresh prices and live usage counts before payment.

export const PROMOTION_TYPES = ['percentage', 'fixed', 'free_shipping', 'buy_x_get_y'] as const
export type PromotionType = (typeof PROMOTION_TYPES)[number]

export const PROMOTION_STATUSES = ['draft', 'active', 'paused', 'archived'] as const
export type PromotionStatus = (typeof PROMOTION_STATUSES)[number]

export const PROMOTION_TYPE_LABEL: Record<PromotionType, string> = {
  percentage: 'Percentage off',
  fixed: 'Fixed amount off',
  free_shipping: 'Free shipping',
  buy_x_get_y: 'Buy X, get Y',
}

/** Which items an offer covers. Empty products and collections mean every item. */
export type PromotionScope = {
  productIds: string[]
  collectionIds: string[]
  /** Pack sizes such as "1 L". Empty means every size. */
  packSizes: string[]
  excludedProductIds: string[]
  excludedCollectionIds: string[]
}

export interface Promotion {
  id: string
  name: string
  /** Null for an automatic offer, which applies without a code. */
  code: string | null
  type: PromotionType
  status: PromotionStatus
  /** Percentage off, or for buy X get Y the discount on the free items (100 = free). */
  percentOff: number | null
  amountOffMinor: number | null
  buyQuantity: number | null
  getQuantity: number | null
  scope: PromotionScope
  minSpendMinor: number
  minQuantity: number
  maxDiscountMinor: number | null
  /** ISO timestamps. */
  startsAt: string | null
  endsAt: string | null
  stackable: boolean
  usageLimit: number | null
  perCustomerLimit: number | null
}

/** One cart line, priced. */
export interface PromotionLine {
  sku: string
  quantity: number
  unitPriceMinor: number
  productId: string
  collectionIds: string[]
  packSize: string
}

/** The one place a catalog pack becomes a priced line, for the preview, cart and checkout alike. */
export function promotionLine(product: CatalogProduct, variant: CatalogVariant, quantity: number): PromotionLine {
  return {
    sku: variant.sku, quantity, unitPriceMinor: Math.round(variant.price * 100),
    productId: product.id, collectionIds: product.collectionIds, packSize: variant.packSize ?? '',
  }
}

export type Deduction = {
  promotionId: string
  name: string
  code: string | null
  type: PromotionType
  amountMinor: number
}

export interface PromotionQuote {
  /** In calculation order, one row per offer, so each saving can be shown on its own line. */
  deductions: Deduction[]
  itemDiscountMinor: number
  shippingDiscountMinor: number
  /** Why the entered code is not applied, when it is not. */
  couponError: string | null
}

export const EMPTY_SCOPE: PromotionScope = { productIds: [], collectionIds: [], packSizes: [], excludedProductIds: [], excludedCollectionIds: [] }

// Stacked offers always apply in this order: item offers first, then order-wide
// amounts, then shipping, so the same cart always gives the same result.
const CALCULATION_ORDER: PromotionType[] = ['buy_x_get_y', 'percentage', 'fixed', 'free_shipping']

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
export const formatPromotionDate = (iso: string) => dateFormat.format(new Date(iso))

/** Codes are case-insensitive and stored in capitals. */
export function normalizeCode(value: unknown) {
  return typeof value === 'string' ? value.trim().toUpperCase() : ''
}
export const isValidCode = (code: string) => /^[A-Z0-9-]{3,30}$/.test(code)

/** Different wrong codes a visitor may try in an hour, before codes stop being checked. */
export const WRONG_COUPON_CODES_PER_HOUR = 10

/** A short summary such as "10% off" or "Buy 2, get 1 free". */
export function describeOffer(promotion: Pick<Promotion, 'type' | 'percentOff' | 'amountOffMinor' | 'buyQuantity' | 'getQuantity'>) {
  if (promotion.type === 'percentage') return `${promotion.percentOff ?? 0}% off`
  if (promotion.type === 'fixed') return `${formatINRMinor(promotion.amountOffMinor ?? 0)} off`
  if (promotion.type === 'free_shipping') return 'Free shipping'
  const reward = promotion.percentOff === 100 ? 'free' : `${promotion.percentOff ?? 0}% off`
  return `Buy ${promotion.buyQuantity ?? 0}, get ${promotion.getQuantity ?? 0} ${reward}`
}

export type PromotionState = Exclude<PromotionStatus, 'active'> | 'live' | 'scheduled' | 'expired'

/** The status shown to staff, including schedule. */
export function promotionState(promotion: Promotion, now: Date): PromotionState {
  if (promotion.status !== 'active') return promotion.status
  if (promotion.startsAt && new Date(promotion.startsAt) > now) return 'scheduled'
  if (promotion.endsAt && new Date(promotion.endsAt) <= now) return 'expired'
  return 'live'
}

function isEligible(scope: PromotionScope, line: PromotionLine, ignorePackSize = false) {
  const included = (!scope.productIds.length && !scope.collectionIds.length)
    || scope.productIds.includes(line.productId)
    || line.collectionIds.some((id) => scope.collectionIds.includes(id))
  const excluded = scope.excludedProductIds.includes(line.productId)
    || line.collectionIds.some((id) => scope.excludedCollectionIds.includes(id))
  const sizeMatches = ignorePackSize || !scope.packSizes.length || scope.packSizes.includes(line.packSize)
  return included && !excluded && sizeMatches
}

const requiredQuantity = (promotion: Promotion) =>
  Math.max(promotion.minQuantity, promotion.type === 'buy_x_get_y' ? (promotion.buyQuantity ?? 0) + (promotion.getQuantity ?? 0) : 0)

/** Whether an offer applies to these lines at this moment, or the reason it does not. */
export function checkPromotion(promotion: Promotion, lines: PromotionLine[], now: Date): { ok: true } | { ok: false; message: string } {
  if (promotion.status === 'paused') return { ok: false, message: 'This offer is paused right now.' }
  if (promotion.status !== 'active') return { ok: false, message: 'This code is not valid.' }
  if (promotion.startsAt && new Date(promotion.startsAt) > now) {
    return { ok: false, message: `This offer starts on ${formatPromotionDate(promotion.startsAt)}.` }
  }
  if (promotion.endsAt && new Date(promotion.endsAt) <= now) {
    return { ok: false, message: `This offer ended on ${formatPromotionDate(promotion.endsAt)}.` }
  }
  const eligible = lines.filter((line) => isEligible(promotion.scope, line))
  if (!eligible.length) {
    const wrongSizeOnly = promotion.scope.packSizes.length && lines.some((line) => isEligible(promotion.scope, line, true))
    return {
      ok: false,
      message: wrongSizeOnly
        ? `This offer applies only to ${promotion.scope.packSizes.join(', ')} packs.`
        : 'None of the items in your cart are included in this offer.',
    }
  }
  const spend = eligible.reduce((total, line) => total + line.unitPriceMinor * line.quantity, 0)
  if (spend < promotion.minSpendMinor) {
    return { ok: false, message: `Add ${formatINRMinor(promotion.minSpendMinor - spend)} more of eligible items to use this offer.` }
  }
  const quantity = eligible.reduce((total, line) => total + line.quantity, 0)
  const missing = requiredQuantity(promotion) - quantity
  if (missing > 0) return { ok: false, message: `Add ${missing} more eligible ${missing === 1 ? 'item' : 'items'} to use this offer.` }
  return { ok: true }
}

/** Spreads a discount over lines in proportion to what is left on each, never below zero. */
function allocate(amount: number, indexes: number[], remaining: number[]) {
  const base = indexes.reduce((total, i) => total + remaining[i], 0)
  let left = amount
  for (const i of indexes) {
    const share = Math.min(remaining[i], Math.floor((amount * remaining[i]) / base))
    remaining[i] -= share
    left -= share
  }
  for (const i of indexes) {
    const share = Math.min(remaining[i], left)
    remaining[i] -= share
    left -= share
  }
}

/** The cheapest eligible units go free (or discounted) for each complete buy + get group. */
function buyGetDiscount(promotion: Promotion, indexes: number[], lines: PromotionLine[], remaining: number[]) {
  const unitPrices = indexes
    .flatMap((i) => Array<number>(lines[i].quantity).fill(remaining[i] / lines[i].quantity))
    .sort((a, b) => b - a)
  const groupSize = (promotion.buyQuantity ?? 0) + (promotion.getQuantity ?? 0)
  const freeUnits = Math.floor(unitPrices.length / groupSize) * (promotion.getQuantity ?? 0)
  const freeValue = unitPrices.slice(unitPrices.length - freeUnits).reduce((total, price) => total + price, 0)
  return (freeValue * (promotion.percentOff ?? 100)) / 100
}

/** Applies a set of offers in calculation order to the same cart. */
function applyOffers(offers: Promotion[], lines: PromotionLine[], shippingMinor: number): Deduction[] {
  const remaining = lines.map((line) => line.unitPriceMinor * line.quantity)
  let shippingLeft = shippingMinor
  const ordered = [...offers].sort((a, b) => CALCULATION_ORDER.indexOf(a.type) - CALCULATION_ORDER.indexOf(b.type) || a.id.localeCompare(b.id))
  const deductions: Deduction[] = []
  for (const offer of ordered) {
    let amount: number
    if (offer.type === 'free_shipping') {
      amount = Math.min(shippingLeft, offer.maxDiscountMinor ?? shippingLeft)
      shippingLeft -= amount
    } else {
      const indexes = lines.flatMap((line, i) => (isEligible(offer.scope, line) ? [i] : []))
      const base = indexes.reduce((total, i) => total + remaining[i], 0)
      const raw = offer.type === 'percentage' ? (base * (offer.percentOff ?? 0)) / 100
        : offer.type === 'fixed' ? offer.amountOffMinor ?? 0
        : buyGetDiscount(offer, indexes, lines, remaining)
      // Whole rupees only, never more than the cap or the eligible amount left.
      amount = Math.floor(Math.min(raw, offer.maxDiscountMinor ?? raw, base) / 100) * 100
      if (amount > 0) allocate(amount, indexes, remaining)
    }
    if (amount > 0) deductions.push({ promotionId: offer.id, name: offer.name, code: offer.code, type: offer.type, amountMinor: amount })
  }
  return deductions
}

const totalOf = (deductions: Deduction[]) => deductions.reduce((total, deduction) => total + deduction.amountMinor, 0)

/**
 * Prices the offers for a cart. Automatic offers apply on their own; a coupon applies
 * when its code is entered. Offers that cannot be combined compete with each other and
 * with the stackable set, and the shopper gets whichever saves the most.
 */
export function quotePromotions(input: {
  lines: PromotionLine[]
  shippingMinor: number
  promotions: Promotion[]
  couponCode?: string | null
  now: Date
}): PromotionQuote {
  const code = normalizeCode(input.couponCode)
  const coupon = code ? input.promotions.find((promotion) => promotion.code === code) : undefined
  let couponError = code && !coupon ? 'This code is not valid.' : null

  const usable = input.promotions.filter((promotion) => {
    if (promotion.code !== null && promotion !== coupon) return false
    const check = checkPromotion(promotion, input.lines, input.now)
    if (!check.ok && promotion === coupon) couponError = check.message
    return check.ok
  })
  // Options that include the coupon come first, so a tie keeps the code the shopper entered.
  const hasCoupon = (option: Promotion[]) => Number(Boolean(coupon && option.includes(coupon)))
  const options = [usable.filter((promotion) => promotion.stackable), ...usable.filter((promotion) => !promotion.stackable).map((promotion) => [promotion])]
    .filter((option) => option.length)
    .sort((a, b) => hasCoupon(b) - hasCoupon(a))
  const deductions = options
    .map((option) => applyOffers(option, input.lines, input.shippingMinor))
    .reduce<Deduction[]>((best, next) => (totalOf(next) > totalOf(best) ? next : best), [])

  if (coupon && !couponError && !deductions.some((deduction) => deduction.promotionId === coupon.id)) {
    const savesOnItsOwn = totalOf(applyOffers([coupon], input.lines, input.shippingMinor)) > 0
    couponError = savesOnItsOwn ? 'Your cart already has a better offer, so this code was not used.'
      : coupon.type === 'free_shipping' ? 'Shipping is already free on this order.'
      : 'This code gives no saving on your cart.'
  }
  const shippingDiscountMinor = totalOf(deductions.filter((deduction) => deduction.type === 'free_shipping'))
  return { deductions, itemDiscountMinor: totalOf(deductions) - shippingDiscountMinor, shippingDiscountMinor, couponError }
}

/**
 * Coerces untrusted form input into a promotion. Settings that do not belong to the
 * chosen type are dropped, so a hidden field can never change the result.
 */
export function parsePromotion(input: unknown): Omit<Promotion, 'id' | 'status'> {
  const source = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const number = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null)
  const ids = (value: unknown) => (Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && id.length <= 200))] : [])
  const date = (value: unknown) => (typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? new Date(value).toISOString() : null)
  const scope = (source.scope && typeof source.scope === 'object' ? source.scope : {}) as Record<string, unknown>
  const type = PROMOTION_TYPES.find((value) => value === source.type) ?? 'percentage'
  const usesPercent = type === 'percentage' || type === 'buy_x_get_y'
  return {
    name: typeof source.name === 'string' ? source.name.trim() : '',
    code: source.code === null ? null : normalizeCode(source.code),
    type,
    percentOff: usesPercent ? number(source.percentOff) : null,
    amountOffMinor: type === 'fixed' ? number(source.amountOffMinor) : null,
    buyQuantity: type === 'buy_x_get_y' ? number(source.buyQuantity) : null,
    getQuantity: type === 'buy_x_get_y' ? number(source.getQuantity) : null,
    scope: {
      productIds: ids(scope.productIds),
      collectionIds: ids(scope.collectionIds),
      packSizes: ids(scope.packSizes),
      excludedProductIds: ids(scope.excludedProductIds),
      excludedCollectionIds: ids(scope.excludedCollectionIds),
    },
    minSpendMinor: number(source.minSpendMinor) ?? 0,
    minQuantity: number(source.minQuantity) ?? 0,
    // A cap only matters when the amount is not already fixed.
    maxDiscountMinor: type === 'fixed' ? null : number(source.maxDiscountMinor),
    startsAt: date(source.startsAt),
    endsAt: date(source.endsAt),
    stackable: source.stackable === true,
    usageLimit: number(source.usageLimit),
    perCustomerLimit: number(source.perCustomerLimit),
  }
}

export type PromotionErrors =Partial<Record<'name' | 'code' | 'value' | 'buyQuantity' | 'getQuantity' | 'minSpend' | 'minQuantity'
  | 'maxDiscount' | 'endsAt' | 'usageLimit' | 'perCustomerLimit' | 'scope', string>>

/** Staff-entered settings. The server runs this too; the database constraints back it up. */
export function validatePromotion(promotion: Promotion): PromotionErrors {
  const errors: PromotionErrors = {}
  const positiveInteger = (value: number | null) => value === null || (Number.isInteger(value) && value > 0)
  if (!promotion.name.trim()) errors.name = 'Give the offer a name shoppers will see.'
  else if (promotion.name.length > 80) errors.name = 'Keep the name under 80 characters.'
  if (promotion.code !== null && !isValidCode(promotion.code)) errors.code = 'Use 3–30 capital letters, numbers or hyphens.'

  if (promotion.type === 'percentage' && !(Number.isInteger(promotion.percentOff) && promotion.percentOff! >= 1 && promotion.percentOff! <= 100)) {
    errors.value = 'Enter a whole percentage from 1 to 100.'
  }
  if (promotion.type === 'fixed') {
    if (!(promotion.amountOffMinor && promotion.amountOffMinor > 0)) errors.value = 'Enter the amount to take off.'
    else if (promotion.minSpendMinor && promotion.amountOffMinor > promotion.minSpendMinor) {
      errors.value = 'The discount cannot be more than the minimum spend.'
    }
  }
  if (promotion.type === 'buy_x_get_y') {
    if (!(Number.isInteger(promotion.buyQuantity) && promotion.buyQuantity! >= 1 && promotion.buyQuantity! <= 20)) errors.buyQuantity = 'Enter 1 to 20.'
    if (!(Number.isInteger(promotion.getQuantity) && promotion.getQuantity! >= 1 && promotion.getQuantity! <= 20)) errors.getQuantity = 'Enter 1 to 20.'
    if (!(Number.isInteger(promotion.percentOff) && promotion.percentOff! >= 1 && promotion.percentOff! <= 100)) errors.value = 'Enter 1 to 100 (100 makes them free).'
  }

  if (!(Number.isInteger(promotion.minSpendMinor) && promotion.minSpendMinor >= 0)) errors.minSpend = 'Enter zero or more.'
  if (!(Number.isInteger(promotion.minQuantity) && promotion.minQuantity >= 0 && promotion.minQuantity <= 99)) errors.minQuantity = 'Enter 0 to 99.'
  if (!positiveInteger(promotion.maxDiscountMinor)) errors.maxDiscount = 'Leave empty or enter more than zero.'
  if (promotion.startsAt && promotion.endsAt && new Date(promotion.endsAt) <= new Date(promotion.startsAt)) {
    errors.endsAt = 'The end must be after the start.'
  }
  if (!positiveInteger(promotion.usageLimit)) errors.usageLimit = 'Leave empty or enter a whole number above zero.'
  if (!positiveInteger(promotion.perCustomerLimit)) errors.perCustomerLimit = 'Leave empty or enter a whole number above zero.'
  else if (promotion.perCustomerLimit && promotion.usageLimit && promotion.perCustomerLimit > promotion.usageLimit) {
    errors.perCustomerLimit = 'Cannot be more than the total limit.'
  }

  const { scope } = promotion
  if (scope.productIds.some((id) => scope.excludedProductIds.includes(id))) errors.scope = 'A product cannot be both included and excluded.'
  else if (scope.collectionIds.some((id) => scope.excludedCollectionIds.includes(id))) errors.scope = 'A category cannot be both included and excluded.'
  return errors
}
