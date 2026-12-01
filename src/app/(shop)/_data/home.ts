import type { ArtSpec } from '@/components/ui/product-art'
import type { ProductSummary } from '@/features/catalog/types'

/*
 * Homepage content for Sanjay Double Kohlu.
 *
 * Interim data so the page can be designed and reviewed before Sanity is
 * populated. Products, collections and posts move to Sanity queries in
 * features/catalog and features/content.
 *
 * PLACEHOLDERS, confirm with the client before launch:
 * - every price, MRP, pack size, rating, review count and item count below
 * - the customer reviews (names in [brackets] are placeholders)
 * - partner and press names (shown as "[Partner logo]" and "[Publication]")
 */

// Colours for the product illustrations.
const mustard = '#C98B1E'
const groundnut = '#D9B26A'
const til = '#7A4A26'
const coconut = '#EFE8D6'
const almond = '#E2B86B'
const flax = '#B8862B'
const ghee = '#F2D88C'
const forest = '#1F3D2B'
const kraft = '#8A5A00'

export const navLinks = [
  { label: 'Shop All', href: '/collections/all' },
  { label: 'Mustard Oil', href: '/collections/mustard-oil' },
  { label: 'Desi Ghee', href: '/collections/desi-ghee' },
  { label: 'Cold-Pressed Oils', href: '/collections/cold-pressed-oils' },
  { label: 'Bulk & Tins', href: '/collections/bulk' },
  { label: 'Gifting', href: '/collections/gifting' },
  { label: 'Shop by Use', href: '/#shop-by-use' },
  { label: 'Our Story', href: '/pages/our-story' },
  { label: 'Blog', href: '/blog' },
]

export interface CategoryTile {
  name: string
  href: string
  count: number
  art: ArtSpec
}

export const categories: CategoryTile[] = [
  {
    name: 'Kachi Ghani Mustard Oil',
    href: '/collections/mustard-oil',
    count: 6,
    art: { kind: 'bottle', fill: mustard, label: 'Mustard' },
  },
  { name: 'Desi Ghee', href: '/collections/desi-ghee', count: 4, art: { kind: 'ghee', fill: ghee, label: 'Desi Ghee' } },
  {
    name: 'Groundnut Oil',
    href: '/collections/groundnut-oil',
    count: 4,
    art: { kind: 'bottle', fill: groundnut, label: 'Groundnut' },
  },
  { name: 'Til (Sesame) Oil', href: '/collections/til-oil', count: 3, art: { kind: 'bottle', fill: til, accent: kraft, label: 'Til' } },
  {
    name: 'Coconut Oil',
    href: '/collections/coconut-oil',
    count: 3,
    art: { kind: 'bottle', fill: coconut, accent: forest, label: 'Coconut' },
  },
  {
    name: 'Almond & Speciality Oils',
    href: '/collections/speciality-oils',
    count: 5,
    art: { kind: 'bottle', fill: almond, accent: kraft, label: 'Almond' },
  },
  {
    name: 'Bulk Tins (5 L & 15 L)',
    href: '/collections/bulk',
    count: 8,
    art: { kind: 'tin', fill: mustard, label: '15 L' },
  },
  { name: 'Gift Packs', href: '/collections/gifting', count: 4, art: { kind: 'box', fill: forest, label: 'Gift' } },
]

export const bestsellers: ProductSummary[] = [
  {
    id: 'p1',
    sku: 'OIL-MUST-1000',
    slug: 'kachi-ghani-mustard-oil-1l',
    name: 'Kachi Ghani Mustard Oil',
    size: '1 L',
    category: 'mustard',
    categoryLabel: 'Kachi Ghani',
    rating: 4.8,
    reviewCount: 640,
    price: 249,
    mrp: 290,
    art: { kind: 'bottle', fill: mustard, label: 'Mustard' },
  },
  {
    id: 'p2',
    sku: 'GHE-DESI-500',
    slug: 'pure-desi-ghee-500ml',
    name: 'Pure Desi Ghee',
    size: '500 ml',
    category: 'ghee',
    categoryLabel: 'Desi Ghee',
    rating: 4.8,
    reviewCount: 512,
    price: 399,
    mrp: 450,
    art: { kind: 'ghee', fill: ghee, label: 'Desi Ghee' },
  },
  {
    id: 'p3',
    sku: 'OIL-GNUT-1000',
    slug: 'cold-pressed-groundnut-oil-1l',
    name: 'Cold-Pressed Groundnut Oil',
    size: '1 L',
    category: 'oils',
    categoryLabel: 'Cold-Pressed Oil',
    rating: 4.7,
    reviewCount: 318,
    price: 329,
    mrp: 380,
    art: { kind: 'bottle', fill: groundnut, label: 'Groundnut' },
  },
  {
    id: 'p4',
    sku: 'OIL-MUST-5000',
    slug: 'kachi-ghani-mustard-oil-5l',
    name: 'Kachi Ghani Mustard Oil',
    size: '5 L',
    category: 'mustard',
    categoryLabel: 'Kachi Ghani',
    rating: 4.8,
    reviewCount: 287,
    price: 1149,
    mrp: 1350,
    art: { kind: 'tin', fill: mustard, label: '5 L' },
  },
  {
    id: 'p5',
    sku: 'OIL-TIL-1000',
    slug: 'kohlu-pressed-til-oil-1l',
    name: 'Kohlu-Pressed Til Oil',
    size: '1 L',
    category: 'oils',
    categoryLabel: 'Cold-Pressed Oil',
    rating: 4.7,
    reviewCount: 201,
    price: 449,
    mrp: 520,
    art: { kind: 'bottle', fill: til, accent: kraft, label: 'Til' },
  },
  {
    id: 'p6',
    sku: 'GHE-DESI-1000',
    slug: 'pure-desi-ghee-1l',
    name: 'Pure Desi Ghee',
    size: '1 L',
    category: 'ghee',
    categoryLabel: 'Desi Ghee',
    rating: 4.8,
    reviewCount: 344,
    price: 749,
    mrp: 850,
    art: { kind: 'ghee', fill: ghee, accent: '#B07F1F', label: 'Desi Ghee' },
  },
  {
    id: 'p7',
    sku: 'BLK-MUST-15L',
    slug: 'mustard-oil-15l-tin',
    name: 'Kachi Ghani Mustard Oil Tin',
    size: '15 L',
    category: 'bulk',
    categoryLabel: 'Bulk Tin',
    rating: 4.8,
    reviewCount: 96,
    price: 3249,
    mrp: 3750,
    art: { kind: 'tin', fill: mustard, label: '15 L' },
  },
  {
    id: 'p8',
    sku: 'OIL-COCO-500',
    slug: 'virgin-coconut-oil-500ml',
    name: 'Virgin Coconut Oil',
    size: '500 ml',
    category: 'oils',
    categoryLabel: 'Cold-Pressed Oil',
    rating: 4.6,
    reviewCount: 158,
    price: 249,
    mrp: 290,
    art: { kind: 'bottle', fill: coconut, accent: forest, label: 'Coconut' },
  },
  {
    id: 'p9',
    sku: 'GFT-KITCHEN-01',
    slug: 'kitchen-essentials-combo',
    name: 'Kitchen Essentials Combo',
    size: 'Oil + Ghee',
    category: 'gifting',
    categoryLabel: 'Combo Pack',
    rating: 4.8,
    reviewCount: 122,
    price: 599,
    mrp: 740,
    art: { kind: 'box', fill: forest, label: 'Combo' },
  },
  {
    id: 'p10',
    sku: 'OIL-ALMD-100',
    slug: 'cold-pressed-almond-oil-100ml',
    name: 'Cold-Pressed Almond Oil',
    size: '100 ml',
    category: 'oils',
    categoryLabel: 'Speciality Oil',
    rating: 4.7,
    reviewCount: 134,
    price: 299,
    mrp: 349,
    art: { kind: 'bottle', fill: almond, accent: kraft, label: 'Almond' },
  },
  {
    id: 'p11',
    sku: 'BLK-GNUT-15L',
    slug: 'groundnut-oil-15l-tin',
    name: 'Groundnut Oil Tin',
    size: '15 L',
    category: 'bulk',
    categoryLabel: 'Bulk Tin',
    rating: 4.7,
    reviewCount: 61,
    price: 4499,
    mrp: 5100,
    art: { kind: 'tin', fill: groundnut, label: '15 L' },
  },
  {
    id: 'p12',
    sku: 'GFT-FESTIVE-01',
    slug: 'festive-oil-ghee-gift-pack',
    name: 'Festive Oil & Ghee Gift Pack',
    size: '3 items',
    category: 'gifting',
    categoryLabel: 'Gift Pack',
    rating: 4.9,
    reviewCount: 74,
    price: 1199,
    mrp: 1399,
    art: { kind: 'box', fill: kraft, accent: '#FBF7F0', label: 'Festive' },
  },
  {
    id: 'p13',
    sku: 'OIL-FLAX-500',
    slug: 'cold-pressed-flaxseed-oil-500ml',
    name: 'Cold-Pressed Alsi (Flaxseed) Oil',
    size: '500 ml',
    category: 'oils',
    categoryLabel: 'Speciality Oil',
    rating: 4.6,
    reviewCount: 88,
    price: 279,
    mrp: 320,
    art: { kind: 'bottle', fill: flax, accent: forest, label: 'Alsi' },
  },
]

export const bestsellerTabs = [
  { value: 'all', label: 'All' },
  { value: 'mustard', label: 'Mustard Oil' },
  { value: 'ghee', label: 'Desi Ghee' },
  { value: 'oils', label: 'Other Oils' },
  { value: 'bulk', label: 'Bulk Tins' },
  { value: 'gifting', label: 'Gift Packs' },
] as const

export type UseIcon = 'everyday' | 'frying' | 'pickles' | 'care' | 'puja'

export const uses: { label: string; href: string; icon: UseIcon }[] = [
  { label: 'Everyday Cooking', href: '/collections/everyday-cooking', icon: 'everyday' },
  { label: 'Deep Frying', href: '/collections/deep-frying', icon: 'frying' },
  { label: 'Pickles & Achaar', href: '/collections/pickles-achaar', icon: 'pickles' },
  { label: 'Hair & Body Care', href: '/collections/hair-body-care', icon: 'care' },
  { label: 'Puja & Diya', href: '/collections/puja-diya', icon: 'puja' },
]

export interface Deal {
  product: ProductSummary
  sold: number
  total: number
}

export const deals: Deal[] = [
  { product: bestsellers[3], sold: 68, total: 100 },
  { product: bestsellers[5], sold: 41, total: 80 },
  { product: bestsellers[2], sold: 57, total: 90 },
  { product: bestsellers[8], sold: 23, total: 60 },
]

// PLACEHOLDERS: replace with real partner and publication logos once confirmed.
export const partners = ['[Partner logo]', '[Partner logo]', '[Partner logo]', '[Partner logo]']
export const pressMentions = ['[Publication]', '[Publication]', '[Publication]', '[Publication]', '[Publication]']

// PLACEHOLDER reviews for layout only. Replace with real verified reviews before launch.
export const reviews = [
  {
    name: '[Customer name]',
    city: '[City]',
    product: 'Kachi Ghani Mustard Oil',
    rating: 5,
    quote:
      'The sharp, pungent smell when you heat it is exactly what mustard oil should be. Our achaar has never tasted better.',
  },
  {
    name: '[Customer name]',
    city: '[City]',
    product: 'Pure Desi Ghee',
    rating: 5,
    quote: 'Grainy, golden and with that real ghee aroma. It tastes just like the ghee made at home in the village.',
  },
  {
    name: '[Customer name]',
    city: '[City]',
    product: 'Mustard Oil 15 L Tin',
    rating: 5,
    quote: 'We switched our dhaba to the 15 L tins. Consistent quality every batch and delivery is always on time.',
  },
]

export const posts = [
  {
    title: 'Kachi Ghani vs Refined Oil: What Is the Difference?',
    tag: 'Oil Guide',
    readTime: '6 min read',
    href: '/blog/kachi-ghani-vs-refined-oil',
    art: { kind: 'bottle', fill: mustard, label: 'Kachi Ghani' } as ArtSpec,
    tint: '#FCEFD3',
  },
  {
    title: 'Choosing the Right Oil for Every Indian Dish',
    tag: 'Cooking',
    readTime: '5 min read',
    href: '/blog/right-oil-for-indian-cooking',
    art: { kind: 'bottle', fill: groundnut, label: 'Groundnut' } as ArtSpec,
    tint: '#F6E7C8',
  },
  {
    title: 'Desi Ghee: The Slow Way, Explained',
    tag: 'Desi Ghee',
    readTime: '4 min read',
    href: '/blog/desi-ghee-explained',
    art: { kind: 'ghee', fill: ghee, label: 'Desi Ghee' } as ArtSpec,
    tint: '#E6EDE8',
  },
]
