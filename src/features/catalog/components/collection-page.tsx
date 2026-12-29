import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowUpRight, ChevronRight } from 'lucide-react'
import { Container } from '@/components/ui/container'
import { Ornament } from '@/components/ui/ornament'
import type { CatalogCollection, CatalogProduct } from '../model'
import { ShopCatalog } from './shop-catalog'

export function CollectionPage({ collection, products, collections }: { collection: CatalogCollection; products: CatalogProduct[]; collections: CatalogCollection[] }) {
  const related = collections.filter((c) => c.id !== collection.id && c.showInNavigation).slice(0, 3)
  return <>
    <Container><nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 py-5 text-xs text-muted">
      <Link href="/" className="hover:text-navy">Home</Link><ChevronRight aria-hidden className="size-3" />
      {collection.slug !== 'all' && <><Link href="/collections/all" className="hover:text-navy">Shop All</Link><ChevronRight aria-hidden className="size-3" /></>}
      <span aria-current="page" className="text-navy">{collection.title}</span>
    </nav></Container>
    <section aria-labelledby="shop-title" className="relative isolate overflow-hidden bg-navy-ink text-white">
      {collection.image && <div className="absolute inset-y-0 right-0 -z-10 w-full md:w-3/5">
        <Image src={collection.image.src} alt={collection.image.alt} fill preload sizes="(min-width: 768px) 60vw, 100vw" className="object-cover opacity-40 md:opacity-80" />
        <div className="absolute inset-0 bg-linear-to-r from-navy-ink via-navy-ink/60 to-navy-ink/10" />
      </div>}
      <Container className="py-16 md:py-24">
        <div className="max-w-xl">
          <p className="mb-5 flex items-center gap-3 text-xs uppercase tracking-[0.28em] text-gold-light"><span aria-hidden className="h-px w-8 bg-gold" />{collection.eyebrow ?? 'The Sanjay Kohlu Wale India Private Limited collection'}</p>
          <h1 id="shop-title" className="font-display text-6xl font-light leading-[1.04] sm:text-7xl lg:text-8xl">{collection.title}</h1>
          <p className="mt-3 font-display text-3xl font-light italic leading-[1.04] text-gold-light sm:text-4xl">A tradition of care.</p>
          <p className="mt-6 max-w-md text-base font-light leading-relaxed text-white/80">{collection.description}</p>
          <a href="#catalog-products" className="mt-8 inline-flex min-h-11 items-center gap-4 border-b border-gold/60 text-xs uppercase tracking-[0.2em] text-gold-light hover:text-white">Explore the collection <ArrowDown aria-hidden className="size-4" /></a>
        </div>
      </Container>
    </section>
    <div className="border-b border-line bg-parchment/40"><Container className="flex flex-wrap items-center justify-between gap-3 py-5 text-xs tracking-wide text-muted"><span>{products.length} {products.length === 1 ? 'product' : 'products'} in this collection</span><span>Discover. Compare. Choose your pack.</span></Container></div>
    <ShopCatalog key={collection.id} products={products} collections={collections} />
    <section aria-labelledby="discover-title" className="border-y border-line bg-parchment/40 py-14 md:py-20">
      <Container>
        <p className="text-xs uppercase tracking-[0.25em] text-gold-ink">Continue exploring</p>
        <h2 id="discover-title" className="mt-3 font-display text-4xl text-navy md:text-5xl">Find your next <em>favourite.</em></h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">{related.map((c) => <Link key={c.id} href={`/collections/${c.slug}`} className="group relative isolate flex min-h-64 items-end overflow-hidden bg-navy-ink p-7 text-white">
          {c.image && <Image src={c.image.src} alt={c.image.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="-z-20 object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transform-none" />}
          <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-navy-ink/90 to-navy-ink/10" />
          <span className="flex w-full items-end justify-between gap-4 font-display text-3xl">{c.title}<ArrowUpRight aria-hidden className="size-5 shrink-0 text-gold-light" /></span>
        </Link>)}</div>
      </Container>
    </section>
    <Container className="flex flex-col items-center gap-5 py-14 text-center md:py-20"><Ornament /><p className="font-display text-3xl text-navy md:text-4xl">A tradition worth <em>coming home to.</em></p><Link href="/" className="inline-flex min-h-11 items-center gap-2 text-xs uppercase tracking-[0.2em] text-gold-ink hover:text-navy">Discover Sanjay Kohlu Wale India Private Limited <ArrowUpRight aria-hidden className="size-4" /></Link></Container>
  </>
}
