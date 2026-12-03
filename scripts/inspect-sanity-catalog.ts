import { getCliClient } from 'sanity/cli'

async function main() {
  const client = getCliClient({ apiVersion: '2026-02-27' }).withConfig({ useCdn: false, perspective: 'raw' })
  const data = await client.fetch(`{
    "products": *[_type == "product"]{
      _id, title, "slug": slug.current, intendedUse,
      "photos": count(images), "hasDescription": defined(shortDescription),
      "hasDeclarations": defined(compliance),
      "collections": count(collections),
      "variants": variants[]{sku, isActive, price, mrp, packType, shippingWeightGrams}
    },
    "collections": *[_type == "collection"]{_id, title, "slug": slug.current}
  }`)
  console.log(JSON.stringify(data, null, 2))
}
main().catch(error => { console.error(error.message); process.exitCode = 1 })
