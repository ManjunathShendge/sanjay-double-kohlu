import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CollectionPage } from '@/features/catalog/components/collection-page'
import { getStorefrontCatalog } from '@/features/catalog/server/storefront'
import { productsInCollection } from '@/features/catalog/model'

type Props = { params: Promise<{ slug: string }> }
export async function generateStaticParams() {
  const { collections } = await getStorefrontCatalog()
  return collections.length ? collections.map(({ slug }) => ({ slug })) : [{ slug: '__empty_catalog__' }]
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const { collections: catalogCollections } = await getStorefrontCatalog()
  const collection = catalogCollections.find((c) => c.slug === slug)
  if (!collection) notFound()
  return { title: collection.title, description: collection.description, alternates: { canonical: `/collections/${slug}` } }
}
export default async function Page({ params }: Props) {
  const { slug } = await params
  const { products: shopProducts, collections: catalogCollections } = await getStorefrontCatalog()
  const collection = catalogCollections.find((c) => c.slug === slug)
  if (!collection) notFound()
  return <CollectionPage collection={collection} products={productsInCollection(shopProducts, collection.id)} collections={catalogCollections} />
}
