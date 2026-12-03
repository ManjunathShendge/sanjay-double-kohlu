'use client'

import { ArrowRight, Check, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'

import { buttonClasses } from '@/components/ui/button'
import { Container } from '@/components/ui/container'
import { cn, formatINR } from '@/lib/utils/format'

import Link from 'next/link'
import { activeVariants, startingPrice, selectCatalog, type CatalogProduct, type CatalogCollection } from '../model'
import { AddToCartButton } from './add-to-cart-button'
import { ProductVisual } from './product-visual'

const priceRanges: { value: string; label: string }[] = [
  { value: '', label: 'All prices' },
  { value: 'under-1000', label: 'Under ₹1,000' },
  { value: '1000-3000', label: '₹1,000–₹3,000' },
  { value: 'over-3000', label: 'Above ₹3,000' },
]

function subscribeQuery(callback: () => void) {
  window.addEventListener('popstate', callback)
  window.addEventListener('catalog-query-change', callback)
  return () => { window.removeEventListener('popstate', callback); window.removeEventListener('catalog-query-change', callback) }
}
const getQuery = () => window.location.search
const serverQuery = () => ''

export function ShopCatalog({ products, collections }: { products: CatalogProduct[]; collections: CatalogCollection[] }) {
  const queryString = useSyncExternalStore(subscribeQuery, getQuery, serverQuery)
  const params = new URLSearchParams(queryString)
  const facets = collections.filter((c) => products.some((p) => p.collectionIds.includes(c.id)))
  if (!facets.some((c) => c.id === params.get('collection'))) params.delete('collection')
  if (!priceRanges.some((p) => p.value === params.get('price'))) params.delete('price')
  const collectionFilter = params.get('collection') ?? ''
  const priceRange = params.get('price') ?? ''
  const search = params.get('q') ?? ''
  const query = search.trim()
  const sort = ['name', 'price-asc', 'price-desc'].includes(params.get('sort') ?? '') ? params.get('sort')! : 'featured'
  const result = selectCatalog(products, params)
  const visible = result.products
  const collectionOptions = [{value: '', label: 'All products'}, ...facets.map((c) => ({value: c.id, label: c.title}))]
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null)
  const id = useId()
  function update(key: string, value: string, replace = false) {
    const next = new URLSearchParams(window.location.search)
    if (value) next.set(key, value); else next.delete(key)
    if (key !== 'page') next.delete('page')
    const url = window.location.pathname + (next.size ? '?' + next.toString() : '') + window.location.hash
    window.history[replace ? 'replaceState' : 'pushState'](null, '', url)
    window.dispatchEvent(new Event('catalog-query-change'))
  }
  const setCollectionFilter = (value: string) => update('collection', value)
  const setPriceRange = (value: string) => update('price', value)
  const setSearch = (value: string) => update('q', value, true)
  const setSort = (value: string) => update('sort', value === 'featured' ? '' : value)
  const filterCount = Number(Boolean(collectionFilter)) + Number(Boolean(priceRange)) + Number(Boolean(query))
  function clearFilters() {
    const next = new URLSearchParams(window.location.search)
    for (const key of ['collection', 'price', 'q', 'page']) next.delete(key)
    window.history.pushState(null, '', window.location.pathname + (next.size ? '?' + next.toString() : '') + window.location.hash)
    window.dispatchEvent(new Event('catalog-query-change'))
  }

  return (
    <section id="catalog-products" aria-labelledby="collection-title" className="scroll-mt-48 py-14 md:py-20">
      <Container>
        <div className="mb-9 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-ink">Find your favourite</p>
            <h2 id="collection-title" className="mt-2 font-display text-4xl text-navy md:text-5xl">The collection, <em>thoughtfully selected.</em></h2>
          </div>
          <p className="max-w-60 text-sm font-light leading-relaxed text-muted">From familiar classics to something a little more distinctive.</p>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-10">
          <aside aria-label="Filter products" className="min-w-0">
            <button type="button" aria-expanded={filtersOpen} aria-controls={`${id}-filters`} onClick={() => setFiltersOpen(!filtersOpen)} className="flex min-h-12 w-full cursor-pointer items-center justify-between border border-line bg-surface px-4 text-sm text-navy lg:hidden">
              <span className="flex items-center gap-2"><SlidersHorizontal aria-hidden className="size-4" /> Filter collection{filterCount > 0 ? ` (${filterCount})` : ''}</span>
              <ChevronDown aria-hidden className={cn('size-4 transition-transform motion-reduce:transition-none', filtersOpen && 'rotate-180')} />
            </button>
            <div id={`${id}-filters`} className={cn('border-b border-line pb-7 lg:block lg:border-b-0 lg:pb-0', filtersOpen ? 'block pt-6 lg:pt-0' : 'hidden')}>
              <div className="mb-6 hidden min-h-11 items-center justify-between border-b border-line pb-4 lg:flex">
                <span className="text-xs font-medium uppercase tracking-[0.2em] text-navy">The collection</span>
                <SlidersHorizontal aria-hidden className="size-4 text-gold-ink" />
              </div>
              <fieldset>
                <legend className="mb-3 text-xs font-medium uppercase tracking-[0.15em] text-muted">Collection</legend>
                <div className="space-y-1">
                  {collectionOptions.map((option) => (
                    <label key={option.value} className={cn('flex min-h-11 cursor-pointer items-center gap-3 px-3 text-sm transition-colors hover:bg-parchment/60', collectionFilter === option.value && 'bg-parchment/70 text-navy')}>
                      <input type="radio" name={`${id}-collectionFilter`} value={option.value} checked={collectionFilter === option.value} onChange={() => setCollectionFilter(option.value)} className="size-4 accent-navy" />
                      <span>{option.label}</span>
                      <span className="ml-auto text-xs text-muted">{option.value === '' ? products.length : products.filter((p) => p.collectionIds.includes(option.value)).length}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className="mt-7 border-t border-line pt-6">
                <legend className="float-left mb-3 w-full text-xs font-medium uppercase tracking-[0.15em] text-muted">Starting price</legend>
                <div className="clear-both">
                  {priceRanges.map((option) => (
                    <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
                      <input type="radio" name={`${id}-price`} checked={priceRange === option.value} onChange={() => setPriceRange(option.value)} className="size-4 accent-navy" />{option.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              {filterCount > 0 && <button type="button" onClick={clearFilters} className="mt-4 min-h-11 cursor-pointer text-xs font-medium uppercase tracking-widest text-gold-ink underline underline-offset-4 hover:text-navy">Clear filters</button>}

            </div>
          </aside>

          <div className="min-w-0">
            <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="w-full sm:max-w-64">
                <label htmlFor={`${id}-search`} className="mb-2 block text-xs text-muted">Find a product</label>
                <div className="relative">
                  <Search aria-hidden className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted" />
                  <input id={`${id}-search`} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the collection" className="h-11 w-full scroll-mt-48 border border-line bg-surface pl-10 pr-3 text-base text-ink placeholder:text-muted focus:border-navy sm:text-sm" />
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <p role="status" aria-live="polite" aria-atomic="true" className="text-xs text-muted">{result.total} of {products.length} products</p>
                <div>
                  <label htmlFor={`${id}-sort`} className="mb-2 block text-xs text-muted">Sort by</label>
                  <select id={`${id}-sort`} value={sort} onChange={(event) => setSort(event.target.value)} className="h-11 max-w-full cursor-pointer scroll-mt-48 border border-line bg-surface px-3 text-base text-navy sm:text-sm">
                    <option value="featured">Collection order</option>
                    <option value="price-asc">Price: low to high</option>
                    <option value="price-desc">Price: high to low</option>
                    <option value="name">Name: A–Z</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex min-h-14 flex-wrap items-center gap-2 py-3 text-xs text-muted">
              <span>Prices from the lowest available pack</span>
              {collectionFilter !== '' && <FilterChip label={collectionOptions.find((option) => option.value === collectionFilter)!.label} onRemove={() => setCollectionFilter('')} />}
              {priceRange !== '' && <FilterChip label={priceRanges.find((option) => option.value === priceRange)!.label} onRemove={() => setPriceRange('')} />}
              {query && <FilterChip label={`Search: ${search.trim()}`} onRemove={() => setSearch('')} />}
            </div>

            {visible.length > 0 ? (
              <ul className="grid grid-cols-1 gap-x-5 gap-y-10 min-[400px]:grid-cols-2 xl:grid-cols-3 xl:gap-x-7">
                {visible.map((product) => (
                  <li key={product.slug}>
                    <article className="group flex h-full flex-col">
                      <button type="button" aria-label={`Explore ${product.name}`} onClick={() => setSelectedProduct(product)} className="relative block aspect-4/5 w-full cursor-pointer overflow-hidden rounded-card bg-parchment text-white">
                        <ProductVisual product={product} sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 35vw, (min-width: 400px) 50vw, 100vw" className="transition-transform duration-700 ease-luxe group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none" />
                        <span aria-hidden className="absolute inset-0 bg-linear-to-t from-navy-ink/70 via-transparent to-navy-ink/10" />
                        <span className="absolute left-4 top-4 border border-white/30 bg-navy-ink/65 px-3 py-1.5 text-[0.65rem] uppercase tracking-[0.16em]">{product.badge ?? 'The collection'}</span>
                        <span aria-hidden className="absolute inset-3 border border-gold-light/0 transition-colors duration-500 group-hover:border-gold-light/70 motion-reduce:transition-none" />
                        <span className="absolute inset-x-5 bottom-5 flex items-center justify-between text-xs tracking-wide">Explore product <span className="grid size-9 place-items-center rounded-full border border-white/60 transition-colors group-hover:bg-gold group-hover:text-navy"><ArrowRight aria-hidden className="size-4" /></span></span>
                      </button>
                      <div className="flex flex-1 flex-col pt-4">
                        <p className="text-[0.65rem] font-medium uppercase tracking-[0.23em] text-gold-ink">{collections.find((c) => product.collectionIds.includes(c.id))?.title}</p>
                        <h3 className="mt-1.5 font-display text-2xl leading-tight text-navy"><Link href={`/products/${product.slug}`} className="inline-flex min-h-11 items-center text-left transition-colors hover:text-gold-ink">{product.name}</Link></h3>
                        <p lang="hi" className="mt-1 text-sm text-muted">{product.hindiName}</p>
                        <div className="mt-auto flex items-baseline justify-between gap-2 pt-4">
                          <p className="text-lg font-medium text-ink">{activeVariants(product).length > 1 && <span className="mr-1.5 text-xs font-normal text-muted">From</span>}{startingPrice(product) === null ? 'Unavailable' : formatINR(startingPrice(product)!)}</p>
                          <span className="text-xs text-muted">{activeVariants(product).length > 1 ? `${activeVariants(product).length} options` : activeVariants(product)[0]?.label}</span>
                        </div>
                        <button type="button" onClick={() => setSelectedProduct(product)} aria-label={`Choose options for ${product.name}`} className="mt-4 flex min-h-11 cursor-pointer items-center justify-between border-t border-line text-xs font-medium uppercase tracking-[0.13em] text-navy transition-colors hover:text-gold-ink">Choose options <span aria-hidden>+</span></button>
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="border border-line bg-surface px-6 py-20 text-center">
                <Search aria-hidden strokeWidth={1} className="mx-auto size-9 text-gold-ink" />
                <h3 className="mt-5 font-display text-3xl text-navy">{products.length ? 'A different selection, perhaps?' : 'Something good is on its way.'}</h3>
                <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">{products.length ? 'No products match these filters. Try another name or explore the full collection.' : 'There are no products in this collection yet. Explore our current selection in Shop All.'}</p>
                {products.length ? <button type="button" onClick={clearFilters} className={buttonClasses('navy', 'md', 'mt-7 cursor-pointer')}>Clear filters</button> : <Link href="/collections/all" className={buttonClasses('navy', 'md', 'mt-7')}>Shop all products</Link>}
              </div>
            )}
            {result.pages > 1 && <nav aria-label="Catalog pagination" className="mt-10 flex items-center justify-center gap-5">
              <button disabled={result.page === 1} onClick={() => update('page', String(result.page - 1))} className="min-h-11 px-4 text-navy disabled:opacity-40">Previous</button>
              <span className="text-sm">Page {result.page} of {result.pages}</span>
              <button disabled={result.page === result.pages} onClick={() => update('page', String(result.page + 1))} className="min-h-11 px-4 text-navy disabled:opacity-40">Next</button>
            </nav>}

          </div>
        </div>
      </Container>
      {selectedProduct && <ProductQuickView key={selectedProduct.slug} product={selectedProduct} onDismiss={() => setSelectedProduct(null)} />}
    </section>
  )
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return <button type="button" onClick={onRemove} aria-label={`Remove ${label} filter`} className="inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 border border-line bg-surface px-3 text-navy hover:border-navy"><span className="min-w-0 break-words">{label}</span><X aria-hidden className="size-3 shrink-0" /></button>
}

function ProductQuickView({ product, onDismiss }: { product: CatalogProduct; onDismiss: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const variants = activeVariants(product)
  const [sku, setSku] = useState(variants[0]?.sku)
  const titleId = useId()
  const chosen = variants.find((option) => option.sku === sku)

  useEffect(() => {
    const dialog = ref.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog?.showModal()
    return () => {
      dialog?.close()
      document.body.style.overflow = previousOverflow
    }
  }, [])

  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={() => { if (!ref.current?.open) onDismiss() }} onClick={(event) => { if (event.target === event.currentTarget) ref.current?.close() }} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-4xl overflow-y-auto border border-line bg-ivory p-0 text-ink shadow-lift backdrop:bg-navy-ink/75 backdrop:backdrop-blur-sm">
      <div className="relative grid md:grid-cols-2">
        <button type="button" autoFocus aria-label="Close product details" onClick={() => ref.current?.close()} className="absolute right-3 top-3 z-10 grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-ivory text-navy hover:bg-parchment"><X aria-hidden className="size-5" /></button>
        <div className="relative aspect-4/3 bg-parchment md:aspect-auto md:min-h-140"><ProductVisual product={{image: chosen?.image ?? product.image}} sizes="(min-width: 768px) 450px, 100vw" /></div>
        <div className="p-6 pt-8 sm:p-9 md:pt-16">
          <p className="text-xs uppercase tracking-[0.22em] text-gold-ink">{product.badge ?? 'The collection'}</p>
          <h2 id={titleId} className="mt-3 font-display text-4xl leading-tight text-navy">{product.name}</h2>
          <p lang="hi" className="mt-3 text-base text-muted">{product.hindiName}</p>
          <p className="mt-5 text-sm leading-relaxed text-muted">{product.note}</p>
          <fieldset className="mt-7">
            <legend className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-navy">Choose your pack</legend>
            <div className="grid grid-cols-2 gap-3">
              {variants.map((option) => <button key={option.sku} type="button" aria-pressed={sku === option.sku} onClick={() => setSku(option.sku)} className={cn('min-h-18 cursor-pointer border px-3 py-3 text-left transition-colors', sku === option.sku ? 'border-navy bg-navy text-white' : 'border-line bg-surface text-navy hover:border-navy')}><span className="flex items-center justify-between text-sm font-medium">{option.label}{sku === option.sku && <Check aria-hidden className="size-4" />}</span><span className={cn('mt-1 block text-xs', sku === option.sku ? 'text-white/80' : 'text-muted')}>{formatINR(option.price)}</span></button>)}
            </div>
          </fieldset>
          {chosen ? <>
            <div className="mt-6 flex items-baseline gap-3"><span className="font-display text-4xl text-navy">{formatINR(chosen.price)}</span><span className="text-sm text-muted">/ {chosen.label}</span></div>
            {chosen.caption && <p className="mt-2 text-xs text-muted">{chosen.caption}</p>}
            <AddToCartButton key={chosen.sku} sku={chosen.sku} productName={`${product.name}, ${chosen.label}`} className="mt-6 cursor-pointer" />
          </> : <p className="mt-6 text-muted">This product is currently unavailable.</p>}
          <Link href={`/products/${product.slug}`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm text-gold-ink underline underline-offset-4">View full product details <ArrowRight aria-hidden className="size-4" /></Link>
          <p className="mt-5 text-xs leading-relaxed text-muted">Check the product label for intended use.</p>
        </div>
      </div>
    </dialog>
  )
}
