'use server'

import { getDatabase, hasDatabaseConfig } from '@/lib/database/postgres'

/**
 * Which of these packs are tracked and have nothing left to sell. Product pages are
 * cached, so they ask for live stock after loading. Untracked packs never sell out.
 */
export async function getSoldOutSkusAction(skus: unknown): Promise<string[]> {
  if (!hasDatabaseConfig() || !Array.isArray(skus) || skus.length > 50) return []
  const valid = skus.filter((sku): sku is string => typeof sku === 'string' && /^[A-Z0-9-]{1,191}$/.test(sku))
  if (!valid.length) return []
  const rows = await getDatabase()<{ sku: string }[]>`
    SELECT sku FROM commerce_inventory
    WHERE sku = ANY(${valid}::text[]) AND (NOT active OR quantity_available - quantity_reserved <= 0)`
  return rows.map((row) => row.sku)
}
