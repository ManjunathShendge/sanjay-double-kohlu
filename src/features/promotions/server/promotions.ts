import 'server-only'

import { cacheLife, cacheTag } from 'next/cache'

import { resolveVariant } from '@/features/cart/model'
import { getStorefrontCatalog } from '@/features/catalog/server/storefront'
import { parseLines } from '@/features/checkout/model'
import { SHIPPING_FLAT_MINOR } from '@/features/orders/model'
import { getDatabase, hasDatabaseConfig, type Transaction } from '@/lib/database/postgres'
import { clientHash } from '@/lib/security/client-hash'
import { isRateLimited, recordRateHit } from '@/lib/security/rate-limit'

import {
  EMPTY_SCOPE, normalizeCode, WRONG_COUPON_CODES_PER_HOUR, parsePromotion, promotionLine, quotePromotions, validatePromotion,
  type Promotion, type PromotionErrors, type PromotionLine, type PromotionQuote, type PromotionStatus,
} from '../model'

/** Cleared whenever staff change an offer, so shoppers see it straight away. */
export const PROMOTIONS_TAG = 'promotions'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface PromotionRow {
  id: string
  name: string
  code: string | null
  type: Promotion['type']
  status: PromotionStatus
  percent_off: number | null
  amount_off_minor: string | null
  buy_quantity: number | null
  get_quantity: number | null
  scope: Partial<Promotion['scope']>
  min_spend_minor: string
  min_quantity: number
  max_discount_minor: string | null
  starts_at: Date | null
  ends_at: Date | null
  stackable: boolean
  usage_limit: number | null
  per_customer_limit: number | null
}

const nullableNumber = (value: string | null) => (value === null ? null : Number(value))

function toPromotion(row: PromotionRow): Promotion {
  return {
    id: row.id, name: row.name, code: row.code, type: row.type, status: row.status,
    percentOff: row.percent_off, amountOffMinor: nullableNumber(row.amount_off_minor),
    buyQuantity: row.buy_quantity, getQuantity: row.get_quantity,
    scope: { ...EMPTY_SCOPE, ...row.scope },
    minSpendMinor: Number(row.min_spend_minor), minQuantity: row.min_quantity,
    maxDiscountMinor: nullableNumber(row.max_discount_minor),
    startsAt: row.starts_at?.toISOString() ?? null, endsAt: row.ends_at?.toISOString() ?? null,
    stackable: row.stackable, usageLimit: row.usage_limit, perCustomerLimit: row.per_customer_limit,
  }
}

export interface PromotionWithUsage extends Promotion {
  /** Paid orders that used it, plus checkouts holding a use while they pay. */
  redeemed: number
  reserved: number
}

export async function listPromotions(): Promise<PromotionWithUsage[]> {
  const rows = await getDatabase()<(PromotionRow & { redeemed: string; reserved: string })[]>`
    SELECT p.*,
      count(r.id) FILTER (WHERE r.status = 'redeemed') AS redeemed,
      count(r.id) FILTER (WHERE r.status = 'reserved') AS reserved
    FROM commerce_promotions p
    LEFT JOIN commerce_promotion_redemptions r ON r.promotion_id = p.id
    GROUP BY p.id
    ORDER BY p.created_at DESC`
  return rows.map((row) => ({ ...toPromotion(row), redeemed: Number(row.redeemed), reserved: Number(row.reserved) }))
}

export async function getPromotion(id: unknown) {
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) return null
  const [row] = await getDatabase()<PromotionRow[]>`SELECT * FROM commerce_promotions WHERE id = ${id}`
  return row ? toPromotion(row) : null
}

/**
 * Active offers, including scheduled and ended ones: the engine checks the dates itself,
 * so a shopper is told "this offer ended" rather than "not valid". Checkout passes its transaction.
 */
export async function getActivePromotions(tx?: Transaction) {
  const sql = tx ?? getDatabase()
  const rows = await sql<PromotionRow[]>`SELECT * FROM commerce_promotions WHERE status = 'active' ORDER BY id`
  return rows.map(toPromotion)
}

const LIMIT_REACHED = 'This offer has been fully used up.'
const CUSTOMER_LIMIT_REACHED = 'You have already used this offer as many times as it allows.'

/** Prices offers with used-up ones left out, and says so when the shopper's code is one of them. */
function quoteWithUsage(lines: PromotionLine[], promotions: Promotion[], couponCode: unknown, blocked: Map<string, string>): PromotionQuote {
  const code = normalizeCode(couponCode)
  const quote = quotePromotions({ lines, shippingMinor: SHIPPING_FLAT_MINOR, promotions: promotions.filter((p) => !blocked.has(p.id)), couponCode: code, now: new Date() })
  const coupon = promotions.find((promotion) => promotion.code === code)
  return coupon && blocked.has(coupon.id) ? { ...quote, couponError: blocked.get(coupon.id)! } : quote
}

/**
 * Live offers with their use counts, for pricing carts on screen. Cached for a minute and
 * cleared when staff change an offer; checkout always re-reads the database before payment.
 */
async function getLivePromotionsCached() {
  'use cache'
  cacheLife('minutes')
  cacheTag(PROMOTIONS_TAG)
  const rows = await getDatabase()<(PromotionRow & { used: string })[]>`
    SELECT p.*, (
      SELECT count(*) FROM commerce_promotion_redemptions r WHERE r.promotion_id = p.id AND r.status <> 'released'
    ) AS used
    FROM commerce_promotions p
    WHERE p.status = 'active'
    ORDER BY p.id`
  return rows.map((row) => ({ ...toPromotion(row), used: Number(row.used) }))
}

/** The offers for a cart as the shopper edits it. Prices come from the cached catalog. */
export async function quoteCart(rawLines: unknown, couponCode: unknown): Promise<PromotionQuote | null> {
  const lines = parseLines(rawLines)
  if (!lines || !hasDatabaseConfig()) return null
  const [{ products }, live] = await Promise.all([getStorefrontCatalog(), getLivePromotionsCached()])
  const priced = lines.flatMap(({ sku, quantity }) => {
    const match = resolveVariant(products, sku)
    return match?.variant.active ? [promotionLine(match.product, match.variant, quantity)] : []
  })
  const blocked = new Map(live.filter((p) => p.usageLimit !== null && p.used >= p.usageLimit).map((p) => [p.id, LIMIT_REACHED]))
  const code = normalizeCode(couponCode)
  if (!code) return quoteWithUsage(priced, live, code, blocked)

  // Wrong codes are limited per visitor, so codes cannot be found by guessing. Each
  // different wrong code counts once: re-pricing a cart with the same typo costs nothing.
  const visitor = `visitor:${await clientHash()}`
  if (await isRateLimited('coupon', [{ subject: visitor, max: WRONG_COUPON_CODES_PER_HOUR }])) {
    return { ...quoteWithUsage(priced, live, '', blocked), couponError: 'Too many codes tried. Please wait an hour and try again.' }
  }
  if (!live.some((promotion) => promotion.code === code)) await recordRateHit('coupon', [visitor], code)
  return quoteWithUsage(priced, live, code, blocked)
}

/**
 * The authoritative price of an order's offers, inside the checkout transaction. Offers
 * with usage limits are locked (in id order, so checkouts never deadlock) before their
 * uses are counted, so two shoppers racing for the last use cannot both get it.
 */
export async function priceOrderOffers(tx: Transaction, input: { lines: PromotionLine[]; couponCode: unknown; email: string; customerId: string | null }) {
  const code = normalizeCode(input.couponCode)
  const candidates = (await getActivePromotions(tx)).filter((promotion) => promotion.code === null || promotion.code === code)
  const limited = candidates.filter((promotion) => promotion.usageLimit !== null || promotion.perCustomerLimit !== null)
  const blocked = new Map<string, string>()
  if (limited.length) {
    const ids = limited.map((promotion) => promotion.id)
    await tx`SELECT id FROM commerce_promotions WHERE id IN ${tx(ids)} ORDER BY id FOR UPDATE`
    const usage = await tx<{ promotion_id: string; used: string; mine: string }[]>`
      SELECT promotion_id, count(*) AS used,
        count(*) FILTER (WHERE email = ${input.email.toLowerCase()} OR customer_id = ${input.customerId}) AS mine
      FROM commerce_promotion_redemptions
      WHERE promotion_id IN ${tx(ids)} AND status <> 'released'
      GROUP BY promotion_id`
    for (const row of usage) {
      const promotion = limited.find((p) => p.id === row.promotion_id)!
      if (promotion.usageLimit !== null && Number(row.used) >= promotion.usageLimit) blocked.set(promotion.id, LIMIT_REACHED)
      else if (promotion.perCustomerLimit !== null && Number(row.mine) >= promotion.perCustomerLimit) blocked.set(promotion.id, CUSTOMER_LIMIT_REACHED)
    }
  }
  return quoteWithUsage(input.lines, candidates, code, blocked)
}

export type SavePromotionResult = { ok: true; id: string } | { ok: false; message: string; errors?: PromotionErrors }

const INVALID = { ok: false as const, message: 'Please review the highlighted settings.' }

/** Creates (no id) or updates an offer. New offers start as drafts unless `activate` is set. */
export async function savePromotion(input: { id?: unknown; promotion: unknown; activate?: boolean }): Promise<SavePromotionResult> {
  const existing = input.id === undefined ? null : await getPromotion(input.id)
  if (input.id !== undefined && !existing) return { ok: false, message: 'This offer no longer exists.' }
  const status: PromotionStatus = input.activate ? 'active' : existing?.status ?? 'draft'
  const promotion: Promotion = { ...parsePromotion(input.promotion), id: existing?.id ?? '', status }
  const errors = validatePromotion(promotion)
  if (Object.keys(errors).length) return { ...INVALID, errors }

  const sql = getDatabase()
  const values = {
    name: promotion.name, code: promotion.code, type: promotion.type, status,
    percent_off: promotion.percentOff, amount_off_minor: promotion.amountOffMinor,
    buy_quantity: promotion.buyQuantity, get_quantity: promotion.getQuantity,
    scope: sql.json(promotion.scope), min_spend_minor: promotion.minSpendMinor, min_quantity: promotion.minQuantity,
    max_discount_minor: promotion.maxDiscountMinor, starts_at: promotion.startsAt, ends_at: promotion.endsAt,
    stackable: promotion.stackable, usage_limit: promotion.usageLimit, per_customer_limit: promotion.perCustomerLimit,
  }
  try {
    const [row] = existing
      ? await sql<{ id: string }[]>`
          UPDATE commerce_promotions SET ${sql(values)}, updated_at = now() WHERE id = ${existing.id} RETURNING id`
      : await sql<{ id: string }[]>`INSERT INTO commerce_promotions ${sql(values)} RETURNING id`
    return { ok: true, id: row.id }
  } catch (error) {
    if (isCodeTaken(error)) return { ...INVALID, errors: { code: 'Another offer that is not archived already uses this code.' } }
    throw error
  }
}

const isCodeTaken = (error: unknown) => (error as { constraint_name?: string }).constraint_name === 'idx_commerce_promotions_code'

const NEXT_STATUS: Record<'activate' | 'pause' | 'archive' | 'restore', { status: PromotionStatus; from: PromotionStatus[] }> = {
  activate: { status: 'active', from: ['draft', 'paused'] },
  pause: { status: 'paused', from: ['active'] },
  archive: { status: 'archived', from: ['draft', 'active', 'paused'] },
  restore: { status: 'draft', from: ['archived'] },
}

export async function changePromotionStatus(input: { id: unknown; change: unknown }): Promise<SavePromotionResult> {
  const promotion = await getPromotion(input.id)
  if (!promotion) return { ok: false, message: 'This offer no longer exists.' }
  const step = NEXT_STATUS[input.change as keyof typeof NEXT_STATUS]
  if (!step || !step.from.includes(promotion.status)) return { ok: false, message: 'That change is not possible from the current status.' }
  if (step.status === 'active' && Object.keys(validatePromotion(promotion)).length) {
    return { ok: false, message: 'Fix this offer’s settings before activating it.' }
  }
  try {
    await getDatabase()`UPDATE commerce_promotions SET status = ${step.status}, updated_at = now() WHERE id = ${promotion.id}`
    return { ok: true, id: promotion.id }
  } catch (error) {
    // Restoring an archived coupon whose code has since been reused.
    if (isCodeTaken(error)) return { ok: false, message: 'Another offer now uses this code. Change one of the codes first.' }
    throw error
  }
}

/** Copies an offer as a new draft. A coupon gets a "-COPY" code, since codes must be unique. */
export async function duplicatePromotion(input: { id: unknown }): Promise<SavePromotionResult> {
  const promotion = await getPromotion(input.id)
  if (!promotion) return { ok: false, message: 'This offer no longer exists.' }
  return savePromotion({
    promotion: {
      ...promotion,
      name: `Copy of ${promotion.name}`.slice(0, 80),
      code: promotion.code ? `${promotion.code.slice(0, 25)}-COPY` : null,
    },
  })
}
