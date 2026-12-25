import { createReadStream, readdirSync } from 'node:fs'
import { join } from 'node:path'

import { getCliClient } from 'sanity/cli'

import { apiVersion } from '../src/sanity/env'

/**
 * Replaces product photos with the AI shoot images, one folder per product.
 * Dry run by default; pass --apply to upload and patch. Products with an open
 * draft are skipped so in-progress Studio edits are never overwritten.
 * Re-running is safe: Sanity reuses an asset when the same file is uploaded again.
 */
const SHOOT_DIR = 'Sanjay Oil Ai Shoot RENAMED ZIP/Sanjay Oil Ai Shoot RENAMED'

// Shoot folder name -> Sanity product title.
const FOLDERS: Record<string, string> = {
  'AMLA HAIR OIL': 'Sanjay Kohlu Amla Hair Oil',
  'BLACK  MUSTARD COLD PRESSED': 'Sanjay Kohlu Cold-Pressed Black Mustard Oil',
  'BLACK MUSTARD OIL JHAL Cold Pressed': 'Sanjay Kohlu Cold-Pressed Black Mustard Oil (Jhal Wala)',
  'BLACK MUSTARD OIL JHAL VALA': 'Sanjay Kohlu Black Mustard Oil (Jhal Wala)',
  'BLACK MUSTARD OIL RAJASTHAN': 'Sanjay Kohlu Black Mustard Oil (Rajasthan)',
  'BLACK TIL COLD PRESSED': 'Sanjay Kohlu Cold-Pressed Black Sesame Oil',
  'BUFFALO CREAM GHEE': 'Desi Buffalo Cream Ghee',
  'BUFFALO DAHI GHEE': 'Desi Buffalo Dahi Bilona Ghee',
  'CASTOR OIL COLD PRESSED': 'Sanjay Kohlu Cold-Pressed Castor Oil',
  'CLOVE OIL': 'Clove Oil',
  'COCONIUT OIL COLD PRESSED': 'Sanjay Kohlu Cold-Pressed Coconut Oil',
  'DESI A2 SAHIWAL COW DAHI GHEE': 'A2 Sahiwal Cow Dahi Bilona Ghee',
  'DESI COW CREAM GHEE': 'Desi Cow Cream Ghee',
  'DESI COW DAHI BILONA GHEEE': 'Desi Cow Dahi Bilona Ghee',
  'DESI GIR A2 COW DAHI GHEE': 'A2 Gir Cow Dahi Bilona Ghee',
  'DESI RATHI A2 COW DAHI GHEE': 'A2 Rathi Cow Dahi Bilona Ghee',
  'DESI RED SINDHI A2 COW DAHI GHEE': 'A2 Red Sindhi Cow Dahi Bilona Ghee',
  'EXTRA VIRGIN OLIVE OIL C P': 'Sanjay Kohlu Cold-Pressed Extra Virgin Olive Oil',
  'FLAX SEED OIL COLD PRESSED': 'Sanjay Kohlu Cold-Pressed Flaxseed Oil',
  'GOLDEN SHOWER YELLOW MUSTARD OIL': 'Golden Shower Yellow Mustard Oil (UP)',
  'GROUNDNUT OIL': 'Sanjay Kohlu Groundnut Oil',
  'GROUNDNUT OIL COLD PRESSED': 'Sanjay Kohlu Cold-Pressed Groundnut Oil',
  'GROUNDNUT REFINED OIL': 'Sanjay Kohlu Refined Groundnut Oil',
  'JASMINE OIL': 'Sanjay Kohlu Jasmine Oil',
  'KALONJI OIL COLD PRESSED': 'Sanjay Kohlu Cold-Pressed Kalonji Oil',
  'Lavender Oil': 'Lavender Oil',
  'MURRAH BUFFALO CREAM GHEE': 'A2 Murrah Buffalo Cream Ghee',
  'MURRAH BUFFALO DAHI GHEE': 'A2 Murrah Buffalo Dahi Bilona Ghee',
  'NEEM OIL COLD PRESSED': 'Sanjay Kohlu Cold-Pressed Neem Oil',
  'RICE BRAN REFINED OIL': 'Sanjay Kohlu Refined Rice Bran Oil',
  'ROSEMARY OIL': 'Rosemary Oil',
  'SANJAY KOHLU SPECIAL HAIR OIL': 'Sanjay Kohlu Special Hair Oil',
  'SANJAY KOLHU SPECIAL PAIN OIL': 'Sanjay Kohlu Special Pain Oil',
  // The label reads "देसी गुडवन्दी" (Gurbandi).
  'SANJAY Wooden Cold Pressed Extra Virgin Organic Almond Oil': 'Sanjay Kohlu Cold-Pressed Gurbandi Almond Oil',
  'SOYA BEEN REFINED OIL': 'Sanjay Kohlu Refined Soybean Oil',
  'SUNFLOWER OIL COLD PRESSED': 'Sanjay Kohlu Cold-Pressed Sunflower Oil',
  'SUNFLOWER REFINED OIL': 'Sanjay Kohlu Refined Sunflower Oil',
  'WALNUT OIL COLD PRESSED': 'Sanjay Kohlu Cold-Pressed Walnut Oil',
  'WHITE  MUSTARD OIL': 'Sanjay Kohlu White Mustard Oil',
  'WHITE MUSTARD COLD PRESSED': 'Sanjay Kohlu Cold-Pressed White Mustard Oil',
  'WHITE TIL OIL': 'Sanjay Kohlu White Sesame Oil',
  'WHITE TIL OIL COLD PRESSED': 'Sanjay Kohlu Cold-Pressed White Sesame Oil',
  'YELLOW  MUSTARD OIL RAJASTHAN': 'Sanjay Kohlu Yellow Mustard Oil (Rajasthan)',
  'YELLOW MUSTARD OIL COLD PRESSED': 'Sanjay Kohlu Cold-Pressed Yellow Mustard Oil',
}

type Product = { _id: string; title: string; slug?: string; hasDraft: boolean }

async function main() {
  const apply = process.argv.includes('--apply')
  const client = getCliClient({ apiVersion }).withConfig({ useCdn: false, perspective: 'raw' })
  if (!client.config().token) throw new Error('Run npm exec -- sanity login, then retry.')

  const products = await client.fetch<Product[]>(
    `*[_type == "product" && !(_id in path("drafts.**")) && title in $titles]{
      _id, title, "slug": slug.current, "hasDraft": defined(*[_id == "drafts." + ^._id][0])
    }`,
    { titles: Object.values(FOLDERS) },
  )

  const folders = readdirSync(SHOOT_DIR, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name)
  const unmapped = folders.filter(folder => !FOLDERS[folder])
  if (unmapped.length) throw new Error(`No product mapped for folder(s): ${unmapped.join(', ')}`)

  const plan = Object.entries(FOLDERS).map(([folder, title]) => {
    const matches = products.filter(product => product.title === title)
    if (matches.length !== 1) throw new Error(`Expected one published product titled "${title}", found ${matches.length}.`)
    const files = readdirSync(join(SHOOT_DIR, folder)).filter(file => /\.(png|jpe?g|webp)$/i.test(file)).sort()
    if (!files.length) throw new Error(`No images in "${folder}".`)
    return { folder, product: matches[0], files }
  })

  for (const { product, files } of plan) {
    console.log(`${product.hasDraft ? 'SKIP (open draft)' : `${files.length} photo(s)`}  ${product.title}`)
  }
  console.log(`${apply ? 'Uploading' : 'Dry run'}: ${plan.reduce((sum, item) => sum + item.files.length, 0)} photos for ${plan.length} products.`)
  if (!apply) return

  for (const { folder, product, files } of plan) {
    if (product.hasDraft) continue
    const images = []
    for (const [index, file] of files.entries()) {
      const asset = await client.assets.upload('image', createReadStream(join(SHOOT_DIR, folder, file)), {
        filename: `${product.slug ?? product._id}-${String(index + 1).padStart(2, '0')}${file.slice(file.lastIndexOf('.')).toLowerCase()}`,
      })
      images.push({
        _type: 'image',
        _key: asset._id.replace(/^image-/, '').slice(0, 12),
        asset: { _type: 'reference', _ref: asset._id },
        alt: index === 0 ? product.title : `${product.title}, photo ${index + 1}`,
      })
    }
    await client.patch(product._id).set({ images }).commit()
    console.log(`Done  ${product.title}`)
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
