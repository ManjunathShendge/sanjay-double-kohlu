import sheet from '@/sanity/data/product-sheet.json'

import type { CatalogProduct, CatalogImage } from '../model'

const presentation: Record<string, {family: string; note: string; image: CatalogImage}> = {
  'white-sesame-oil': {
    family: 'seed', note: 'The classic white sesame, traditionally pressed.',
    image: { src: '/images/hero-sesame.jpg', alt: 'White sesame seeds — ingredient photograph' },
  },
  'neem-oil': {
    family: 'botanical', note: 'A distinctive botanical oil from neem seeds.',
    image: { src: '/images/oil-bottles.jpg', alt: 'Glass oil bottles — illustrative photograph' },
  },
  'castor-oil': {
    family: 'botanical', note: 'Traditional arandi oil, pressed from castor seeds.',
    image: { src: '/images/oil-pour.jpg', alt: 'Golden oil being poured — illustrative photograph' },
  },
  'flaxseed-oil': {
    family: 'seed', note: 'Also known as alsi oil, a seed-pressed original.',
    image: { src: '/images/flaxseed.jpg', alt: 'Flax seeds — ingredient photograph' },
  },
  'gurbandi-almond-oil': {
    family: 'nut', note: 'A distinct almond variety. A tradition of its own.',
    image: { src: '/images/almonds.jpg', alt: 'Almonds — representative ingredient photograph' },
  },
  'mamra-almond-oil': {
    family: 'nut', note: 'Our Mamra almond selection, pressed the kohlu way.',
    image: { src: '/images/almonds.jpg', alt: 'Almonds — representative ingredient photograph' },
  },
  'nigella-oil': {
    family: 'seed', note: 'Kalonji seed oil, part of our speciality collection.',
    image: { src: '/images/oil-bubbles.jpg', alt: 'Oil texture — illustrative photograph' },
  },
  'walnut-oil': {
    family: 'nut', note: 'Akhrot oil, rounding out our nut oil collection.',
    image: { src: '/images/oil-bottles.jpg', alt: 'Glass oil bottles — illustrative photograph' },
  },
}

// Static catalog for the page-design milestone. Only the supplied names and
// prices are used; no draft Sanity data is fetched or exposed to visitors.
// Photos are editorial placeholders, not confirmed product/pack photographs.
export const shopProducts: CatalogProduct[] = sheet.products.map((row) => ({
  id: row.slug, slug: row.slug, name: row.title, hindiName: row.titleHindi,
  note: presentation[row.slug]?.note, image: presentation[row.slug]?.image, badge: 'Wood-pressed',
  collectionIds: ['wood-pressed-oils', ...(presentation[row.slug]?.family ? [presentation[row.slug].family + '-oils'] : []), ...(row.slug === 'white-sesame-oil' ? ['til-oil'] : []), ...(['gurbandi-almond-oil', 'mamra-almond-oil', 'nigella-oil', 'walnut-oil'].includes(row.slug) ? ['speciality-oils'] : [])],
  variants: [
    { sku: row.skuPrefix + '-1L', label: '1 L', price: row.litrePrice, active: true, caption: 'Listed as 900 g' },
    { sku: row.skuPrefix + '-1KG', label: '1 kg', price: row.kilogramPrice, active: true, caption: '1000 g \u00b7 Packing included' },
  ],
}))
