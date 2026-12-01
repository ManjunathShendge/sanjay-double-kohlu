import type { ArtSpec } from '@/components/ui/product-art'

export type ShopCategory = 'mustard' | 'ghee' | 'oils' | 'bulk' | 'gifting'

/** What a product card needs. Maps from the Sanity product and its first variant. */
export interface ProductSummary {
  id: string
  /** Variant SKU added to the cart. */
  sku: string
  slug: string
  name: string
  size: string
  category: ShopCategory
  categoryLabel: string
  rating: number
  reviewCount: number
  /** Rupees, tax inclusive. */
  price: number
  mrp: number
  /** Real photo. When absent, the illustration in `art` is shown. */
  image?: { src: string; alt: string }
  art: ArtSpec
}
