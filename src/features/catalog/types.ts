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
  /** Product photograph. Interim lifestyle photos until product shots are uploaded to Sanity. */
  image: { src: string; alt: string }
}
