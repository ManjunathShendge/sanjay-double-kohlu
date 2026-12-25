import { getCliClient } from 'sanity/cli'

import { apiVersion } from '../src/sanity/env'

/**
 * Takes every published product without a photo off the store, keeping it as a
 * draft in Studio. Add its photos there and click Publish to list it again.
 * Dry run by default; pass --apply to unpublish. An existing draft is kept as is.
 */
async function main() {
  const apply = process.argv.includes('--apply')
  const client = getCliClient({ apiVersion }).withConfig({ useCdn: false, perspective: 'raw' })
  if (!client.config().token) throw new Error('Run npm exec -- sanity login, then retry.')

  const products = await client.fetch<Array<Record<string, unknown> & { _id: string; title?: string; referencedBy: number }>>(
    `*[_type == "product" && !(_id in path("drafts.**")) && !string::startsWith(_id, "sample-") && (!defined(images) || count(images[defined(asset)]) == 0)]{
      ..., "referencedBy": count(*[references(^._id) && !(_id in path("drafts.**"))])
    } | order(title asc)`,
  )
  const referenced = products.filter(product => product.referencedBy > 0)
  if (referenced.length) {
    throw new Error(`Published documents still reference: ${referenced.map(product => product.title).join(', ')}`)
  }

  for (const product of products) console.log(`  ${product.title ?? product._id}`)
  console.log(`${apply ? 'Unpublishing' : 'Dry run'}: ${products.length} products without photos.`)
  if (!apply || !products.length) return

  let transaction = client.transaction()
  for (const product of products) {
    const draft: Record<string, unknown> = { ...product, _id: `drafts.${product._id}`, _type: 'product' }
    for (const key of ['_rev', '_createdAt', '_updatedAt', 'referencedBy']) delete draft[key]
    transaction = transaction.createIfNotExists(draft as { _id: string; _type: string }).delete(product._id)
  }
  await transaction.commit()
  console.log('Done. These products are now drafts in Studio.')
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
