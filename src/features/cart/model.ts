import type { CatalogProduct } from '@/features/catalog/model'

export const CART_STORAGE_KEY = 'sanjay-double-kohlu:cart'
export const CART_STORAGE_VERSION = 1
export const CART_MAX_QUANTITY = 99

export interface StoredCartLine {
  sku: string
  quantity: number
}

export interface StoredCart {
  version: 1
  lines: StoredCartLine[]
}

export interface ResolvedCartLine {
  sku: string
  quantity: number
  product?: CatalogProduct
  variant?: CatalogProduct['variants'][number]
  available: boolean
  reason?: 'unknown' | 'inactive'
  unitPriceMinor: number
  lineTotalMinor: number
  image: { src: string; alt: string } | undefined
}

export interface CartSnapshot {
  reference: string
  createdAt: string
  lines: ResolvedCartLine[]
  subtotalMinor: number
  customer: {
    fullName: string
    email: string
    phone: string
    addressLine1: string
    addressLine2?: string
    city: string
    state: string
    postalCode: string
    country: string
    deliveryNote?: string
  }
}

export function normalizeQuantity(quantity: unknown, fallback = 1): number {
  if (typeof quantity !== 'number' || !Number.isInteger(quantity)) return fallback
  return Math.min(CART_MAX_QUANTITY, Math.max(1, quantity))
}

export function resolveVariant(products: CatalogProduct[], sku: string) {
  for (const product of products) {
    const variant = product.variants.find((item) => item.sku === sku)
    if (variant) return { product, variant }
  }
  return null
}

export function resolveCartLines(products: CatalogProduct[], lines: StoredCartLine[]): ResolvedCartLine[] {
  return lines.map((line) => {
    const match = resolveVariant(products, line.sku)
    if (!match) {
      return {
        ...line,
        available: false,
        reason: 'unknown',
        unitPriceMinor: 0,
        lineTotalMinor: 0,
        image: undefined,
      }
    }
    const available = match.variant.active && Number.isFinite(match.variant.price) && match.variant.price >= 0
    const unitPriceMinor = available ? Math.round(match.variant.price * 100) : 0
    return {
      sku: line.sku,
      quantity: normalizeQuantity(line.quantity),
      product: match.product,
      variant: match.variant,
      available,
      reason: available ? undefined : 'inactive',
      unitPriceMinor,
      lineTotalMinor: unitPriceMinor * normalizeQuantity(line.quantity),
      image: match.variant.image ?? match.product.image,
    }
  })
}

export function mergeCartLine(lines: StoredCartLine[], sku: string, quantity: number): StoredCartLine[] {
  const safeQuantity = normalizeQuantity(quantity)
  const existing = lines.find((line) => line.sku === sku)
  if (!existing) return [...lines, { sku, quantity: safeQuantity }]
  return lines.map((line) => line.sku === sku
    ? { ...line, quantity: normalizeQuantity(line.quantity + safeQuantity) }
    : line)
}

export function parseStoredCart(raw: string | null): StoredCartLine[] {
  if (!raw) return []
  try {
    const value = JSON.parse(raw) as Partial<StoredCart>
    if (value.version !== CART_STORAGE_VERSION || !Array.isArray(value.lines)) return []
    return value.lines
      .filter((line): line is StoredCartLine =>
        !!line && typeof line === 'object'
        && typeof line.sku === 'string'
        && typeof line.quantity === 'number'
        && Number.isInteger(line.quantity)
        && line.quantity >= 1
        && line.quantity <= CART_MAX_QUANTITY)
      .filter((line, index, all) => all.findIndex((item) => item.sku === line.sku) === index)
  } catch {
    return []
  }
}

export function subtotalMinor(lines: ResolvedCartLine[]) {
  return lines.reduce((total, line) => line.available ? total + line.lineTotalMinor : total, 0)
}
