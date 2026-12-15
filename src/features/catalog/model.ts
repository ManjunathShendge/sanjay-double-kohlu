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
  variants: CatalogVariant[]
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

export function activeVariants(product: CatalogProduct) {
  return product.variants.filter((v) => v.active && Number.isFinite(v.price) && v.price >= 0)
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
