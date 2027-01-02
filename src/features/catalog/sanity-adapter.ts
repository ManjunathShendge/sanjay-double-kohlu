import type { CatalogCollection, CatalogImage, CatalogProduct } from './model'

export interface SanityCatalogImage { url?: string | null; alt?: string | null }
export interface SanityCatalogProduct {
  _id: string
  title: string
  titleHindi?: string | null
  slug: string
  shortDescription?: string | null
  intendedUse?: string | null
  collectionIds?: string[] | null
  image?: SanityCatalogImage | null
  images?: SanityCatalogImage[] | null
  gstRatePercent?: number | null
  seo?: { metaTitle?: string | null; metaDescription?: string | null; noIndex?: boolean | null } | null
  variants?: Array<{
    sku?: string | null; label?: string | null; price?: number | null; mrp?: number | null; packType?: string | null
    isActive?: boolean | null
    netQuantity?: { value?: number | null; unit?: string | null } | null
  }> | null
}
export interface SanityCatalogCollection {
  _id: string; slug: string; title: string; description?: string | null
  image?: SanityCatalogImage | null; showInNavigation?: boolean | null
}

function image(value: SanityCatalogImage | null | undefined, fallback: string): CatalogImage | undefined {
  if (!value?.url?.startsWith('https://cdn.sanity.io/images/')) return undefined
  return { src: `${value.url}?w=1200&auto=format`, alt: value.alt || fallback }
}

/** Published documents only. Missing activation or an invalid price never enables a pack. */
export function mapSanityProduct(product: SanityCatalogProduct): CatalogProduct {
  return {
    id: product._id, slug: product.slug.trim(), name: product.title,
    hindiName: product.titleHindi || undefined, note: product.shortDescription || undefined,
    image: image(product.image, product.title),
    images: (product.images ?? []).map((photo) => image(photo, product.title)).filter((photo) => photo !== undefined),
    collectionIds: product.collectionIds ?? [],
    gstRatePercent: typeof product.gstRatePercent === 'number' ? product.gstRatePercent : undefined,
    seo: product.seo ? {
      title: product.seo.metaTitle || undefined, description: product.seo.metaDescription || undefined,
      noIndex: product.seo.noIndex === true,
    } : undefined,
    variants: (product.variants ?? []).filter((variant) => Boolean(variant.sku)).map((variant) => {
      const amount = variant.netQuantity?.value
      const unit = variant.netQuantity?.unit
      const packSize = amount && unit ? `${amount} ${unit === 'l' ? 'L' : unit}` : undefined
      const label = variant.label?.trim() || packSize || ''
      const validPrice = typeof variant.price === 'number' && Number.isFinite(variant.price) && variant.price > 0
      return {
        sku: variant.sku!, label: label || 'Pack details unavailable', price: validPrice ? variant.price! : 0,
        mrp: typeof variant.mrp === 'number' ? variant.mrp : undefined, packSize, packType: variant.packType || undefined,
        active: variant.isActive === true && validPrice && Boolean(label)
          && Boolean(product.intendedUse && product.intendedUse !== 'unconfirmed'),
      }
    }),
  }
}

export function mapSanityCollection(collection: SanityCatalogCollection): CatalogCollection {
  return {
    id: collection._id, slug: collection.slug.trim(), title: collection.title,
    description: collection.description || '', image: image(collection.image, collection.title),
    showInNavigation: collection.showInNavigation !== false,
  }
}

export function assertUniqueSkus(products: CatalogProduct[]) {
  const seen = new Set<string>()
  for (const product of products) for (const variant of product.variants) {
    if (seen.has(variant.sku)) throw new Error(`Duplicate catalog SKU: ${variant.sku}`)
    seen.add(variant.sku)
  }
}
