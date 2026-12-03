import type { Metadata } from 'next'
import { CollectionPage } from '@/features/catalog/components/collection-page'
import { allProductsCollection } from '@/features/catalog/data/collections'
import { getStorefrontCatalog } from '@/features/catalog/server/storefront'

export const metadata: Metadata = {
  title: 'Shop All', description: allProductsCollection.description,
  alternates: { canonical: '/collections/all' },
}
export default async function ShopAllPage() {
  const { products: shopProducts, collections: catalogCollections } = await getStorefrontCatalog()
  return <CollectionPage collection={allProductsCollection} products={shopProducts} collections={catalogCollections} />
}
