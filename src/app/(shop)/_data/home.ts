import type { ProductSummary } from '@/features/catalog/types'

/*
 * Homepage content for Sanjay Kohlu Wale India Private Limited.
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

// Interim photography (see public/images/CREDITS.md). Swap for real product
// shots from Sanity before launch.
export const photos = {
  mustardOil: { src: '/images/hero-oil-jar.jpg', alt: 'Glass jar of golden mustard oil' },
  ghee: { src: '/images/ghee-jar.jpg', alt: 'Jar of grainy, golden desi ghee' },
  groundnut: { src: '/images/hero-groundnut.jpg', alt: 'Groundnuts and cold-pressed groundnut oil' },
  sesame: { src: '/images/hero-sesame.jpg', alt: 'Sesame seeds and til oil' },
  coconut: { src: '/images/hero-coconut.jpg', alt: 'Fresh coconut and virgin coconut oil' },
  almonds: { src: '/images/almonds.jpg', alt: 'Almonds' },
  flaxseed: { src: '/images/flaxseed.jpg', alt: 'Flax seeds' },
  bottles: { src: '/images/oil-bottles.jpg', alt: 'Glass bottles of cold-pressed oil' },
  bubbles: { src: '/images/oil-bubbles.jpg', alt: 'Fresh oil streaming from the press' },
  hamper: { src: '/images/gift-hamper.jpg', alt: 'Premium festive gift hamper' },
  pour: { src: '/images/oil-pour.jpg', alt: 'Golden oil pouring in a slow stream' },
  field: { src: '/images/mustard-field.jpg', alt: 'Mustard fields in full yellow bloom' },
  seeds: { src: '/images/mustard-seeds.jpg', alt: 'Mustard seeds, close up' },
  press: { src: '/images/oil-mill.jpg', alt: 'Golden oil running from the press' },
  tadka: { src: '/images/tadka-cooking.jpg', alt: 'Spices tempering in hot oil' },
  frying: { src: '/images/deep-frying.jpg', alt: 'Frying in a kadai' },
  pickles: { src: '/images/pickles.jpg', alt: 'Homemade achaar in jars' },
  care: { src: '/images/hair-oil.jpg', alt: 'Oil for hair and body care' },
  diya: { src: '/images/diya.jpg', alt: 'A lit brass diya' },
  spices: { src: '/images/spices-kitchen.jpg', alt: 'Indian spices on a dark table' },
} as const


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
  image: { src: string; alt: string }
}

export const categories: CategoryTile[] = [
  {
    name: 'Kachi Ghani Mustard Oil',
    href: '/collections/mustard-oil',
    count: 6,
    image: photos.mustardOil,
  },
  { name: 'Desi Ghee', href: '/collections/desi-ghee', count: 4, image: photos.ghee },
  {
    name: 'Groundnut Oil',
    href: '/collections/groundnut-oil',
    count: 4,
    image: photos.groundnut,
  },
  { name: 'Til (Sesame) Oil', href: '/collections/til-oil', count: 3, image: photos.sesame },
  {
    name: 'Coconut Oil',
    href: '/collections/coconut-oil',
    count: 3,
    image: photos.coconut,
  },
  {
    name: 'Almond & Speciality Oils',
    href: '/collections/speciality-oils',
    count: 5,
    image: photos.almonds,
  },
  {
    name: 'Bulk Tins (5 L & 15 L)',
    href: '/collections/bulk',
    count: 8,
    image: photos.press,
  },
  { name: 'Gift Packs', href: '/collections/gifting', count: 4, image: photos.hamper },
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
    image: photos.mustardOil,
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
    image: photos.ghee,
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
    image: photos.groundnut,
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
    image: photos.bottles,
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
    image: photos.sesame,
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
    image: photos.ghee,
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
    image: photos.press,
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
    image: photos.coconut,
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
    image: photos.bottles,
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
    image: photos.almonds,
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
    image: photos.press,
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
    image: photos.hamper,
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
    image: photos.flaxseed,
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

export const uses: {
  label: string
  note: string
  href: string
  image: { src: string; alt: string }
  /** CSS object-position for the tall panel crop. */
  focus?: string
}[] = [
  { label: 'Everyday Cooking', note: 'The aroma of a proper tadka', href: '/collections/everyday-cooking', image: photos.tadka },
  { label: 'Deep Frying', note: 'High smoke point, clean finish', href: '/collections/deep-frying', image: photos.frying },
  { label: 'Pickles & Achaar', note: 'Pungent, preserving, traditional', href: '/collections/pickles-achaar', image: photos.pickles },
  { label: 'Hair & Body Care', note: 'Warm oil, slow ritual', href: '/collections/hair-body-care', image: photos.care },
  { label: 'Puja & Diya', note: 'A pure flame for every prayer', href: '/collections/puja-diya', image: photos.diya, focus: '74% 72%' },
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
    image: photos.bubbles,
  },
  {
    title: 'Choosing the Right Oil for Every Indian Dish',
    tag: 'Cooking',
    readTime: '5 min read',
    href: '/blog/right-oil-for-indian-cooking',
    image: photos.spices,
  },
  {
    title: 'Desi Ghee: The Slow Way, Explained',
    tag: 'Desi Ghee',
    readTime: '4 min read',
    href: '/blog/desi-ghee-explained',
    image: photos.ghee,
  },
]
