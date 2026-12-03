import 'server-only'

import { getDatabase } from '@/lib/database/postgres'
import { resolveVariant } from '@/features/cart/model'
import { getFreshCartProducts, getStorefrontCatalog } from '@/features/catalog/server/storefront'
import { parseStockCount } from '@/features/orders/model'

import type { AdminActionResult } from './orders'

export interface StockRow {
  sku: string
  productName: string
  productSlug: string
  packLabel: string
  /** Switched off in Studio, so it cannot be bought whatever the stock. */
  hiddenInStudio: boolean
  tracked: boolean
  onHand: number
  /** Held for orders awaiting payment. */
  reserved: number
  updatedAt: Date | null
}

/** Every pack in the catalog with its stock, products in alphabetical order. */
export async function listStock(): Promise<StockRow[]> {
  const [{ products }, inventory] = await Promise.all([
    getStorefrontCatalog(),
    getDatabase()<{ sku: string; quantity_available: number; quantity_reserved: number; updated_at: Date }[]>`
      SELECT sku, quantity_available, quantity_reserved, updated_at FROM commerce_inventory`,
  ])
  const bySku = new Map(inventory.map((row) => [row.sku, row]))
  return products.flatMap((product) => product.variants.map((variant) => {
    const stock = bySku.get(variant.sku)
    return {
      sku: variant.sku,
      productName: product.name,
      productSlug: product.slug,
      packLabel: variant.label,
      hiddenInStudio: !variant.active,
      tracked: Boolean(stock),
      onHand: stock?.quantity_available ?? 0,
      reserved: stock?.quantity_reserved ?? 0,
      updatedAt: stock?.updated_at ?? null,
    }
  }))
}

async function skuExists(sku: string): Promise<boolean> {
  if (!/^[A-Z0-9-]{1,191}$/.test(sku)) return false
  return Boolean(resolveVariant(await getFreshCartProducts([sku]), sku))
}

/** Starts tracking a pack, or sets how many are on the shelf. */
export async function setStock(input: { sku: unknown; count: unknown; actorEmail: string }): Promise<AdminActionResult> {
  const sku = typeof input.sku === 'string' ? input.sku : ''
  if (!(await skuExists(sku))) return { ok: false, message: 'This pack is no longer in the catalog.' }
  return getDatabase().begin(async (tx) => {
    const [current] = await tx<{ quantity_available: number; quantity_reserved: number }[]>`
      SELECT quantity_available, quantity_reserved FROM commerce_inventory WHERE sku = ${sku} FOR UPDATE`
    const parsed = parseStockCount(input.count, current?.quantity_reserved ?? 0)
    if (!parsed.ok) return parsed
    await tx`
      INSERT INTO commerce_inventory (sku, quantity_available, quantity_reserved, active, updated_at)
      VALUES (${sku}, ${parsed.count}, 0, TRUE, now())
      ON CONFLICT (sku) DO UPDATE SET quantity_available = EXCLUDED.quantity_available, active = TRUE, updated_at = now()`
    await tx`
      INSERT INTO commerce_inventory_events (sku, kind, quantity_before, quantity_after, actor_email)
      VALUES (${sku}, ${current ? 'set' : 'track'}, ${current?.quantity_available ?? null}, ${parsed.count}, ${input.actorEmail})`
    return { ok: true as const, message: parsed.count === 0 ? 'Saved. This pack now shows as sold out.' : `Saved: ${parsed.count} in stock.` }
  })
}

/** Stops counting a pack, so it sells without a limit again. */
export async function untrackStock(input: { sku: unknown; actorEmail: string }): Promise<AdminActionResult> {
  if (typeof input.sku !== 'string') return { ok: false, message: 'Choose a pack.' }
  const sku = input.sku
  return getDatabase().begin(async (tx) => {
    const [current] = await tx<{ quantity_available: number; quantity_reserved: number }[]>`
      SELECT quantity_available, quantity_reserved FROM commerce_inventory WHERE sku = ${sku} FOR UPDATE`
    if (!current) return { ok: true as const, message: 'This pack is not tracked.' }
    if (current.quantity_reserved > 0) {
      return { ok: false as const, message: 'Some of this pack is held for an order awaiting payment. Try again in 30 minutes.' }
    }
    await tx`DELETE FROM commerce_inventory WHERE sku = ${sku}`
    await tx`
      INSERT INTO commerce_inventory_events (sku, kind, quantity_before, quantity_after, actor_email)
      VALUES (${sku}, 'untrack', ${current.quantity_available}, NULL, ${input.actorEmail})`
    return { ok: true as const, message: 'Stopped tracking. This pack now sells without a limit.' }
  })
}
