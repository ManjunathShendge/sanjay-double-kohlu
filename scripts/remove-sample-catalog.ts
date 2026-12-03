import { getCliClient } from 'sanity/cli'

import { apiVersion } from '../src/sanity/env'

/** Deletes every sample product and collection (published and draft) and their unused images. */
async function main() {
  const apply = process.argv.includes('--apply')
  const client = getCliClient({ apiVersion }).withConfig({ useCdn: false, perspective: 'raw' })
  if (!client.config().token) throw new Error('Run npm exec -- sanity login, then retry.')

  const ids = await client.fetch<string[]>(
    '*[_type in ["product", "collection"] && (string::startsWith(_id, "sample-") || string::startsWith(_id, "drafts.sample-"))]._id',
  )
  const referencedBy = await client.fetch<string[]>(
    '*[!(_id in $ids) && references($ids)]._id',
    { ids },
  )
  if (referencedBy.length) {
    throw new Error(`Real documents still reference sample data; edit them first: ${referencedBy.join(', ')}`)
  }
  console.log(`${apply ? 'Removing' : 'Dry run'}: ${ids.length} sample documents.`)
  if (!apply || !ids.length) return

  // Bundles reference other sample products, so delete them all in one transaction.
  let transaction = client.transaction()
  for (const id of ids) transaction = transaction.delete(id)
  await transaction.commit()

  const assets = await client.fetch<string[]>(
    '*[_type == "sanity.imageAsset" && string::startsWith(originalFilename, "sample-") && count(*[references(^._id)]) == 0]._id',
  )
  for (const id of assets) await client.delete(id)
  console.log(`Removed ${ids.length} documents and ${assets.length} unused sample images.`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Sample catalog removal failed.')
  process.exitCode = 1
})
