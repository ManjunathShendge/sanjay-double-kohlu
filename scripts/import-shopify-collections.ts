import { getCliClient } from 'sanity/cli'

import { apiVersion } from '../src/sanity/env'

/**
 * Replaces the sample collections with the store's Shopify collections that hold at
 * least one product (Shopify admin export, 5 Dec 2026). Shopify's "Home page" list is
 * left out (the homepage picks its own products) and its two "Wooden cold press oils"
 * collections become one. Dry run by default; pass --apply to write.
 */
const collections = [
  { slug: 'wooden-cold-pressed-oils', title: 'Wooden Cold-Pressed Oils', sortOrder: 10, description: 'Oils pressed slowly in a wooden kohlu, unrefined and full of natural aroma.' },
  { slug: 'edible-oils', title: 'Edible Oils', sortOrder: 20, description: 'Oils for everyday cooking, tadka and dressing.' },
  { slug: 'mustard-oils', title: 'Mustard Oils', sortOrder: 30, description: 'Kachi ghani mustard oil with its sharp, pungent bite.' },
  { slug: 'desi-ghee', title: 'Desi Ghee', sortOrder: 40, description: 'Pure desi ghee, slow-cooked for a rich, grainy texture.' },
]

// The store's own products (drafts) by SKU prefix. Castor and neem oil are not food,
// so they never go into Edible Oils.
const assignments: Record<string, string[]> = {
  'OIL-CAST': ['wooden-cold-pressed-oils'],
  'OIL-NEEM': ['wooden-cold-pressed-oils'],
  'OIL-FLAX': ['wooden-cold-pressed-oils', 'edible-oils'],
  'OIL-ALM-GUR': ['wooden-cold-pressed-oils', 'edible-oils'],
  'OIL-ALM-MAM': ['wooden-cold-pressed-oils', 'edible-oils'],
  'OIL-NIG': ['wooden-cold-pressed-oils', 'edible-oils'],
  'OIL-WAL': ['wooden-cold-pressed-oils', 'edible-oils'],
  'OIL-WSES': ['wooden-cold-pressed-oils', 'edible-oils'],
}

const collectionId = (slug: string) => `collection-${slug}`

async function main() {
  const apply = process.argv.includes('--apply')
  const client = getCliClient({ apiVersion }).withConfig({ useCdn: false, perspective: 'raw' })
  if (!client.config().token) throw new Error('Run npm exec -- sanity login, then retry.')

  const sampleIds = await client.fetch<string[]>(
    '*[_type == "collection" && (string::startsWith(_id, "sample-") || string::startsWith(_id, "drafts.sample-"))]._id',
  )
  const publishedSampleIds = sampleIds.map((id) => id.replace(/^drafts\./, ''))
  const linked = await client.fetch<Array<{ _id: string; _type: string }>>(
    '*[!(_id in $ids) && references($ids)]{_id, _type}',
    { ids: publishedSampleIds },
  )
  const strays = linked.filter((doc) => doc._type !== 'product')
  if (strays.length) throw new Error(`Non-product documents use sample collections; edit them first: ${strays.map((d) => d._id).join(', ')}`)

  const products = await client.fetch<Array<{ _id: string; title: string; skus: string[] | null }>>(
    '*[_type == "product" && !string::startsWith(_id, "sample-") && !string::startsWith(_id, "drafts.sample-")]{_id, title, "skus": variants[].sku}',
  )
  const plan = products.flatMap((product) => {
    const prefix = Object.keys(assignments).find((key) => product.skus?.some((sku) => sku.startsWith(`${key}-`)))
    return prefix ? [{ ...product, slugs: assignments[prefix] }] : []
  })

  console.log(`${apply ? 'Applying' : 'Dry run'}:`)
  console.log(`  create ${collections.length} collections: ${collections.map((c) => c.title).join(', ')}`)
  console.log(`  unlink ${linked.length} sample products and delete ${sampleIds.length} sample collections`)
  for (const item of plan) console.log(`  ${item.title} -> ${item.slugs.join(', ')}`)
  const unmatched = Object.keys(assignments).filter((key) => !plan.some((item) => item.skus?.some((sku) => sku.startsWith(`${key}-`))))
  if (unmatched.length) console.log(`  no product found for: ${unmatched.join(', ')}`)
  if (!apply) return

  // One transaction, so the store never shows a half-replaced menu.
  let transaction = client.transaction()
  for (const c of collections) {
    transaction = transaction.createOrReplace({
      _id: collectionId(c.slug),
      _type: 'collection',
      title: c.title,
      slug: { _type: 'slug', current: c.slug },
      kind: 'category',
      description: c.description,
      showInNavigation: true,
      sortOrder: c.sortOrder,
    })
  }
  for (const doc of linked) {
    transaction = transaction.patch(doc._id, (patch) => patch.unset(publishedSampleIds.map((id) => `collections[_ref == "${id}"]`)))
  }
  for (const id of sampleIds) transaction = transaction.delete(id)
  for (const item of plan) {
    transaction = transaction.patch(item._id, (patch) => patch.set({
      collections: item.slugs.map((slug) => ({ _type: 'reference', _key: slug, _ref: collectionId(slug) })),
    }))
  }
  await transaction.commit()
  console.log('Done.')
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Collection import failed.')
  process.exitCode = 1
})
