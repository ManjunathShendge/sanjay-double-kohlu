import fs from 'node:fs'
import path from 'node:path'
import { getCliClient } from 'sanity/cli'

import { apiVersion } from '../src/sanity/env'
import { SAMPLE_IMAGES, sampleCollections, sampleProducts } from './sample-catalog-data'

const productId = (key: string) => `sample-product-${key}`
const collectionId = (key: string) => `sample-collection-${key}`
const key = (value: string) => value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) + Math.random().toString(36).slice(2, 8)

async function main() {
  const apply = process.argv.includes('--apply')
  const client = getCliClient({ apiVersion }).withConfig({ useCdn: false, perspective: 'raw' })
  if (!client.config().token) throw new Error('Run npm exec -- sanity login, then retry.')

  const skus = sampleProducts.flatMap((product) => product.variants.map((variant) => variant.sku))
  const clashes = await client.fetch<string[]>(
    '*[_type == "product" && !string::startsWith(_id, "sample-") && !string::startsWith(_id, "drafts.sample-") && count(variants[sku in $skus]) > 0].title',
    { skus },
  )
  if (clashes.length) throw new Error(`These real products already use a sample SKU: ${clashes.join(', ')}`)

  console.log(`${apply ? 'Seeding' : 'Dry run'}: ${sampleCollections.length} collections, ${sampleProducts.length} products, ${skus.length} variants (dataset ${client.config().dataset}).`)
  if (!apply) return

  // Sanity stores identical files once, so re-running reuses the same assets.
  const assets = new Map<string, string>()
  for (const name of SAMPLE_IMAGES) {
    const file = path.join(process.cwd(), 'public', 'images', `${name}.jpg`)
    const asset = await client.assets.upload('image', fs.createReadStream(file), { filename: `sample-${name}.jpg` })
    assets.set(name, asset._id)
  }
  const imageRef = (name: string, alt: string) => {
    const ref = assets.get(name)
    if (!ref) throw new Error(`Missing sample image ${name}`)
    return { _type: 'image', _key: key(name), alt, asset: { _type: 'reference', _ref: ref } }
  }

  let transaction = client.transaction()
  for (const collection of sampleCollections) {
    transaction = transaction.createOrReplace({
      _id: collectionId(collection.key),
      _type: 'collection',
      title: collection.title,
      slug: { _type: 'slug', current: collection.key },
      kind: collection.kind,
      description: collection.description,
      image: { ...imageRef(collection.image, collection.title), _key: undefined },
      showInNavigation: collection.showInNavigation ?? true,
      sortOrder: collection.sortOrder,
    })
  }

  for (const product of sampleProducts) {
    transaction = transaction.createOrReplace({
      _id: productId(product.key),
      _type: 'product',
      kind: product.bundle ? 'bundle' : 'single',
      title: product.title,
      titleHindi: product.titleHindi,
      slug: { _type: 'slug', current: product.key },
      intendedUse: product.use,
      collections: product.collections.map((collection) => ({ _type: 'reference', _key: key(collection), _ref: collectionId(collection) })),
      images: [imageRef(product.image, product.alt)],
      shortDescription: product.short,
      description: [{
        _type: 'block', _key: key('body'), style: 'normal', markDefs: [],
        children: [{ _type: 'span', _key: key('span'), text: product.description, marks: [] }],
      }],
      highlights: product.highlights,
      extractionMethod: product.method,
      ingredients: product.ingredients,
      usageInstructions: product.usage,
      storageInstructions: 'Store in a cool, dry place away from direct sunlight. Close the cap tightly after use.',
      variants: product.variants.map((variant) => ({
        _type: 'productVariant',
        _key: key(variant.sku),
        sku: variant.sku,
        label: variant.label,
        netQuantity: { value: variant.value, unit: variant.unit },
        packType: variant.pack,
        packingCharge: 'included',
        mrp: variant.mrp,
        price: variant.price,
        shippingWeightGrams: variant.weight,
        isActive: true,
      })),
      bundleItems: product.bundle?.map((item) => ({
        _type: 'bundleItem',
        _key: key(item.sku),
        product: { _type: 'reference', _ref: productId(item.product) },
        sku: item.sku,
        quantity: item.quantity,
      })),
      compliance: {
        manufacturerName: 'SAMPLE DATA - replace before launch',
        manufacturerAddress: 'Sample address - replace before launch',
        countryOfOrigin: 'India',
        hsnCode: product.hsn,
        gstRatePercent: product.gst,
        shelfLifeMonths: product.use === 'food' ? 9 : 18,
        consumerCare: 'Sample consumer care details - replace before launch',
      },
      catalogSource: {
        reference: 'SAMPLE DATA',
        notes: 'Invented demo product. Remove with npm run catalog:remove-samples before launch.',
      },
    })
  }

  const result = await transaction.commit()
  console.log(`Published ${result.results.length} sample documents. Remove them with npm run catalog:remove-samples.`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Sample catalog seed failed.')
  process.exitCode = 1
})
