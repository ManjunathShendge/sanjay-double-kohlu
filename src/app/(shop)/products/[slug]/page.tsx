import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ArrowUpRight, ChevronRight } from 'lucide-react'
import { Container } from '@/components/ui/container'
import { Ornament } from '@/components/ui/ornament'
import { ProductDetails } from '@/features/catalog/components/product-details'
import { ProductVisual } from '@/features/catalog/components/product-visual'
import { getStorefrontCatalog } from '@/features/catalog/server/storefront'
import { startingPrice } from '@/features/catalog/model'
import { formatINR } from '@/lib/utils/format'

type Props = { params: Promise<{ slug: string }> }
export async function generateStaticParams() {
  const { products } = await getStorefrontCatalog()
  return products.length ? products.map(({ slug }) => ({ slug })) : [{ slug: '__empty_catalog__' }]
}
export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug} = await params
  const { products: shopProducts } = await getStorefrontCatalog()
  const product = shopProducts.find((p) => p.slug === slug)
  if (!product) notFound()
  return { robots: product.seo?.noIndex ? { index: false } : undefined, title: product.seo?.title ?? product.name, description: product.seo?.description ?? product.note ?? `Explore ${product.name} from Sanjay Kohlu Wale India Private Limited.`, alternates: {canonical: `/products/${slug}`} }
}
// The slug is read behind Suspense so the shared page shell can load instantly on navigation.
export default function Page({ params }: Props) {
  return <Suspense fallback={<ProductSkeleton />}><ProductContent params={params} /></Suspense>
}

function ProductSkeleton() {
  return <Container><div role="status" aria-label="Loading product" className="grid gap-10 pb-16 pt-16 md:grid-cols-2 lg:gap-20">
    <div className="aspect-4/5 animate-pulse rounded-card bg-parchment motion-reduce:animate-none" />
    <div className="space-y-5 lg:pt-5"><div className="h-14 w-3/4 animate-pulse rounded-btn bg-parchment motion-reduce:animate-none" /><div className="h-6 w-1/2 animate-pulse rounded-btn bg-parchment motion-reduce:animate-none" /><div className="h-24 animate-pulse rounded-btn bg-parchment motion-reduce:animate-none" /><div className="h-13 animate-pulse rounded-btn bg-navy/20 motion-reduce:animate-none" /></div>
  </div></Container>
}

async function ProductContent({params}: Props) {
  const {slug} = await params
  const { products: shopProducts, collections: catalogCollections } = await getStorefrontCatalog()
  const product = shopProducts.find((p) => p.slug === slug)
  if (!product) notFound()
  const collections = catalogCollections.filter((c) => product.collectionIds.includes(c.id))
  const related = shopProducts.filter((p) => p.id !== product.id && p.collectionIds.some((id) => product.collectionIds.includes(id))).slice(0, 3)
  return <>
    <Container>
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 py-6 text-xs text-muted"><Link href="/" className="hover:text-navy">Home</Link><ChevronRight aria-hidden className="size-3" /><Link href="/collections/all" className="hover:text-navy">Shop All</Link><ChevronRight aria-hidden className="size-3" /><span aria-current="page" className="text-navy">{product.name}</span></nav>
      <ProductDetails key={product.id} product={product} collections={collections} />
    </Container>
    <section className="bg-navy-ink py-14 text-center text-white md:py-20"><Container className="flex flex-col items-center"><p className="text-xs uppercase tracking-[0.28em] text-gold-light">Sanjay Kohlu Wale India Private Limited</p><h2 className="mt-5 max-w-2xl font-display text-4xl leading-tight md:text-5xl">Familiar traditions.<br /><em className="text-gold-light">Thoughtfully selected.</em></h2><div className="mt-7"><Ornament /></div><Link href="/collections/all" className="mt-6 inline-flex min-h-11 items-center gap-3 text-xs uppercase tracking-[0.2em] text-gold-light hover:text-white">Explore the collection<ArrowUpRight aria-hidden className="size-4" /></Link></Container></section>
    {related.length > 0 && <section aria-labelledby="related-title" className="py-16 md:py-24"><Container><p className="text-xs uppercase tracking-[0.25em] text-gold-ink">Continue exploring</p><h2 id="related-title" className="mt-3 font-display text-4xl text-navy md:text-5xl">A few more <em>favourites.</em></h2><div className="mt-9 grid gap-8 sm:grid-cols-3">{related.map((p) => <Link key={p.id} href={`/products/${p.slug}`} className="group"><div className="relative aspect-4/5 overflow-hidden rounded-card bg-parchment"><ProductVisual product={p} sizes="(min-width: 640px) 33vw, 100vw" className="transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none" /></div><h3 className="mt-4 font-display text-2xl text-navy group-hover:text-gold-ink">{p.name}</h3><p className="mt-2 text-sm text-muted">{startingPrice(p) === null ? 'Unavailable' : `From ${formatINR(startingPrice(p)!)}`}</p></Link>)}</div></Container></section>}
  </>
}
