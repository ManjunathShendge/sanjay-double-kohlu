export interface CatalogImage { src: string; alt: string }
export interface CatalogVariant {
  sku: string
  label: string
  price: number
  mrp?: number
  /** Net quantity such as "1 L" or "500 g", whatever the pack label says. Offers can target it. */
  packSize?: string
  /** Bottle, jar, can and so on. */
  packType?: string
  active: boolean
  caption?: string
  image?: CatalogImage
}
export interface CatalogProduct {
  id: string
  slug: string
  name: string
  hindiName?: string
  collectionIds: string[]
  note?: string
  badge?: string
  image?: CatalogImage
  /** Every product photo in Studio order; the first matches image. */
  images?: CatalogImage[]
  variants: CatalogVariant[]
  /** GST rate included in the prices, from the product or the store default. */
  gstRatePercent?: number
  seo?: { title?: string; description?: string; noIndex?: boolean }
}
export interface CatalogCollection {
  id: string
  slug: string
  title: string
  description: string
  eyebrow?: string
  image?: CatalogImage
  showInNavigation?: boolean
}

/** Photos for the gallery: a pack's own photo if it has one, otherwise every product photo. */
export function productPhotos(product: CatalogProduct, variant?: CatalogVariant): CatalogImage[] {
  if (variant?.image) return [variant.image]
  if (product.images?.length) return product.images
  return product.image ? [product.image] : []
}
/** Changes whenever the photo set does, so the gallery can restart from the first photo. */
export const galleryKey = (photos: CatalogImage[]) => photos.map((photo) => photo.src).join('|')

export function activeVariants(product: CatalogProduct) {
  return product.variants.filter((v) => v.active && Number.isFinite(v.price) && v.price >= 0)
}
/**
 * The catalogue number in a SKU, such as 3 in SK-03-100ML or [1, 2] in SK-01-02-100G.
 * Shared across brands, so it keeps the price list's order: SK-01, GS-02, SK-03 and so on.
 */
function catalogNumber(sku: string): [number, number] | null {
  const match = /^[A-Z]+-(\d+)(?:-(\d+))?-/.exec(sku)
  return match ? [Number(match[1]), Number(match[2] ?? 0)] : null
}
const compareNumbers = (a: [number, number], b: [number, number]) => a[0] - b[0] || a[1] - b[1]
/** Price-list order by catalogue number. Products without one keep their order, after the rest. */
export function sortByCatalogNumber(products: CatalogProduct[]) {
  const keys = new Map(products.map((product) => {
    const numbers = product.variants.map((variant) => catalogNumber(variant.sku))
      .filter((key): key is [number, number] => key !== null)
    return [product, numbers.length ? numbers.sort(compareNumbers)[0] : null] as const
  }))
  return [...products].sort((a, b) => {
    const ak = keys.get(a), bk = keys.get(b)
    if (!ak || !bk) return ak ? -1 : bk ? 1 : 0
    return compareNumbers(ak, bk)
  })
}
export function startingPrice(product: CatalogProduct) {
  const variants = activeVariants(product)
  return variants.length ? Math.min(...variants.map((v) => v.price)) : null
}
export function productsInCollection(products: CatalogProduct[], id: string) {
  return products.filter((product) => product.collectionIds.includes(id))
}
export function selectCatalog(products: CatalogProduct[], params: URLSearchParams, pageSize = 12) {
  const q = (params.get('q') ?? '').trim().toLocaleLowerCase()
  const collection = params.get('collection') ?? ''
  const range = params.get('price') ?? ''
  const sort = params.get('sort') ?? 'featured'
  const matches = products.filter((p) => {
    const price = startingPrice(p)
    return (!collection || p.collectionIds.includes(collection))
      && (!q || `${p.name} ${p.hindiName ?? ''}`.toLocaleLowerCase().includes(q))
      && (!range || (price !== null && (
        (range === 'under-1000' && price < 1000)
        || (range === '1000-3000' && price >= 1000 && price <= 3000)
        || (range === 'over-3000' && price > 3000))))
  }).sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name, 'en-IN')
    if (sort !== 'price-asc' && sort !== 'price-desc') return 0
    const ap = startingPrice(a), bp = startingPrice(b)
    if (ap === null) return bp === null ? 0 : 1
    if (bp === null) return -1
    return sort === 'price-desc' ? bp - ap : ap - bp
  })
  const pages = Math.max(1, Math.ceil(matches.length / pageSize))
  const requested = Number(params.get('page') ?? 1)
  const page = Math.min(pages, Math.max(1, Number.isFinite(requested) ? Math.floor(requested) : 1))
  return { products: matches.slice((page - 1) * pageSize, page * pageSize), total: matches.length, page, pages }
}
