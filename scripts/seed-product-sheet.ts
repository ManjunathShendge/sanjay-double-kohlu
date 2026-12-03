import { getCliClient } from 'sanity/cli'

import { planProductSheetImport, productSheetDrafts, type ExistingSheetProduct } from '../src/sanity/data/product-sheet'
import { apiVersion } from '../src/sanity/env'

async function main() {
  const apply = process.argv.includes('--apply')
  const client = getCliClient({ apiVersion }).withConfig({
    useCdn: false,
    perspective: 'raw',
  })
  if (!client.config().token) {
    throw new Error('Sanity login is required to check existing drafts. Run npm exec -- sanity login, then retry with --with-user-token.')
  }

  const drafts = productSheetDrafts()
  const slugs = drafts.map((product) => product.slug.current)
  const skus = drafts.flatMap((product) => product.variants.map((variant) => variant.sku))
  const existing = await client.fetch<ExistingSheetProduct[]>(
    '*[_type == "product" && (slug.current in $slugs || count(variants[sku in $skus]) > 0)]{_id, "slug": slug.current, "skus": variants[].sku}',
    { slugs, skus },
  )
  const missing = planProductSheetImport(existing)

  console.log(`${apply ? 'Import' : 'Dry run'}: ${missing.length} new drafts; ${drafts.length - missing.length} existing products skipped.`)
  for (const draft of missing) console.log(`${draft.title}: 1 L = INR ${draft.variants[0].price}; 1 kg = INR ${draft.variants[1].price}`)
  if (!apply || missing.length === 0) return

  // A trailing dot asks Sanity to generate a random ID within the drafts namespace.
  // One transaction ensures that a failed import cannot leave a partial catalog.
  let transaction = client.transaction()
  for (const draft of missing) transaction = transaction.create({ ...draft, _id: 'drafts.' })
  const result = await transaction.commit()
  console.log(`Created ${result.results.length} drafts. Nothing was published; all variants are inactive.`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Product-sheet import failed.')
  process.exitCode = 1
})
