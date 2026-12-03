/**
 * SAMPLE DATA for development and demos. Every price, description and legal field
 * here is invented. Documents use `sample-` IDs and `DEMO-` SKUs so
 * `npm run catalog:remove-samples` can delete them all before launch.
 */

type Unit = 'ml' | 'l' | 'g' | 'kg'
type Pack = 'bottle' | 'jar' | 'pouch' | 'can' | 'tin' | 'box'
type Use = 'food' | 'external' | 'other'
type Method = 'cold-pressed' | 'wood-pressed' | 'expeller-pressed'

export interface SampleVariant { sku: string; value: number; unit: Unit | 'pieces'; pack: Pack; price: number; mrp: number; weight: number; label?: string }
export interface SampleCollection { key: string; title: string; kind: 'category' | 'need' | 'campaign'; description: string; image: string; sortOrder: number; showInNavigation?: boolean }
export interface SampleProduct {
  key: string
  title: string
  titleHindi?: string
  image: string
  alt: string
  use: Use
  method?: Method
  collections: string[]
  short: string
  description: string
  highlights: string[]
  ingredients: string
  usage: string
  hsn: string
  gst: number
  variants: SampleVariant[]
  bundle?: Array<{ product: string; sku: string; quantity: number }>
}

/** Licensed local photos (see public/images/CREDITS.md). */
export const SAMPLE_IMAGES = [
  'almonds', 'deep-frying', 'diya', 'flaxseed', 'ghee-jar', 'gift-hamper', 'hair-oil', 'hero-coconut',
  'hero-groundnut', 'hero-oil-jar', 'hero-sesame', 'mustard-field', 'mustard-seeds', 'oil-bottles',
  'oil-bubbles', 'oil-mill', 'oil-pour', 'pickles', 'spices-kitchen', 'tadka-cooking',
] as const

export const sampleCollections: SampleCollection[] = [
  { key: 'mustard-oil', title: 'Kachi Ghani Mustard Oil', kind: 'category', description: 'Pungent, golden mustard oil pressed slowly in the traditional kohlu.', image: 'mustard-field', sortOrder: 1 },
  { key: 'cold-pressed-oils', title: 'Cold-Pressed Oils', kind: 'category', description: 'Groundnut, sesame, coconut and sunflower oils pressed without added heat.', image: 'oil-bottles', sortOrder: 2 },
  { key: 'desi-ghee', title: 'Desi Ghee', kind: 'category', description: 'Grainy, aromatic ghee for everyday cooking and festive sweets.', image: 'ghee-jar', sortOrder: 3 },
  { key: 'nut-seed-oils', title: 'Nut & Seed Oils', kind: 'category', description: 'Small-batch almond, flaxseed, kalonji and black sesame oils.', image: 'almonds', sortOrder: 4 },
  { key: 'hair-body-care', title: 'Hair & Body Care', kind: 'need', description: 'Oils for massage, hair care and pooja. For external use as labelled.', image: 'hair-oil', sortOrder: 5 },
  { key: 'bulk-tins', title: 'Bulk & Tins', kind: 'category', description: 'Larger tins for big kitchens, families and festive cooking.', image: 'oil-mill', sortOrder: 6 },
  { key: 'gift-packs', title: 'Gift Packs', kind: 'campaign', description: 'Ready-to-gift boxes of our kitchen favourites.', image: 'gift-hamper', sortOrder: 7 },
  // "Shop by Use" groups: shown on the homepage, kept out of the main menu.
  { key: 'everyday-cooking', title: 'Everyday Cooking', kind: 'need', description: 'Oils and ghee for daily tadka, sabzi and roti.', image: 'tadka-cooking', sortOrder: 20, showInNavigation: false },
  { key: 'deep-frying', title: 'Deep Frying', kind: 'need', description: 'Oils that hold up to high heat for pakoras, puris and sweets.', image: 'deep-frying', sortOrder: 21, showInNavigation: false },
  { key: 'pickles-achaar', title: 'Pickles & Achaar', kind: 'need', description: 'Pungent oils and spices for homemade achaar.', image: 'pickles', sortOrder: 22, showInNavigation: false },
  { key: 'puja-diya', title: 'Puja & Diya', kind: 'need', description: 'Ghee and oils for diyas and daily prayer.', image: 'diya', sortOrder: 23, showInNavigation: false },
]

const oilUsage = 'Use for everyday cooking, tadka and frying. Shake gently before use.'

export const sampleProducts: SampleProduct[] = [
  {
    key: 'kachi-ghani-mustard-oil', title: 'Kachi Ghani Mustard Oil', titleHindi: 'कच्ची घानी सरसों तेल', image: 'hero-oil-jar', alt: 'Glass jar of golden mustard oil',
    use: 'food', method: 'wood-pressed', collections: ['mustard-oil', 'everyday-cooking', 'deep-frying', 'pickles-achaar'],
    short: 'Our signature mustard oil, slow-pressed in a wooden kohlu for a sharp aroma and deep golden colour.',
    description: 'Pressed from selected black and yellow mustard seeds at low speed, so the oil keeps its natural pungency. Ideal for North Indian curries, pickles and deep frying.',
    highlights: ['Wood pressed', 'Strong natural pungency', 'No added colour'], ingredients: 'Mustard seed oil.', usage: oilUsage, hsn: '1514', gst: 5,
    variants: [
      { sku: 'DEMO-MUS-KG-1L', value: 1, unit: 'l', pack: 'bottle', price: 249, mrp: 280, weight: 1000 },
      { sku: 'DEMO-MUS-KG-5L', value: 5, unit: 'l', pack: 'can', price: 1149, mrp: 1299, weight: 4900 },
    ],
  },
  {
    key: 'yellow-mustard-oil', title: 'Yellow Mustard Oil', titleHindi: 'पीली सरसों का तेल', image: 'mustard-field', alt: 'Field of flowering yellow mustard',
    use: 'food', method: 'wood-pressed', collections: ['mustard-oil', 'everyday-cooking'],
    short: 'A milder mustard oil from yellow mustard seed, for families who prefer a gentler taste.',
    description: 'Yellow mustard gives a lighter colour and softer pungency than black mustard. A versatile oil for sabzis, parathas and shallow frying.',
    highlights: ['Mild pungency', 'Wood pressed', 'Everyday cooking'], ingredients: 'Yellow mustard seed oil.', usage: oilUsage, hsn: '1514', gst: 5,
    variants: [
      { sku: 'DEMO-MUS-YL-1L', value: 1, unit: 'l', pack: 'bottle', price: 229, mrp: 260, weight: 1000 },
      { sku: 'DEMO-MUS-YL-2L', value: 2, unit: 'l', pack: 'bottle', price: 449, mrp: 510, weight: 1950 },
    ],
  },
  {
    key: 'pickle-mustard-oil', title: 'Achaar Special Mustard Oil', titleHindi: 'अचार स्पेशल सरसों तेल', image: 'pickles', alt: 'Jars of Indian pickles',
    use: 'food', method: 'wood-pressed', collections: ['mustard-oil', 'pickles-achaar'],
    short: 'A bold, extra-pungent mustard oil selected for homemade achaar.',
    description: 'Pressed from small, sharp mustard seed for the punch traditional pickles need. Pour generously over mango, lemon or chilli achaar.',
    highlights: ['Extra pungent', 'For pickling', 'Wood pressed'], ingredients: 'Mustard seed oil.', usage: 'Heat until it smokes lightly, cool, then pour over pickle ingredients.', hsn: '1514', gst: 5,
    variants: [{ sku: 'DEMO-MUS-PK-2L', value: 2, unit: 'l', pack: 'bottle', price: 479, mrp: 540, weight: 1950 }],
  },
  {
    key: 'mustard-oil-15l-tin', title: 'Mustard Oil 15 L Tin', titleHindi: 'सरसों तेल 15 लीटर टिन', image: 'oil-mill', alt: 'Traditional oil mill pressing seeds',
    use: 'food', method: 'wood-pressed', collections: ['mustard-oil', 'bulk-tins', 'deep-frying'],
    short: 'Our kachi ghani mustard oil in a sealed 15 litre tin for large kitchens and festive cooking.',
    description: 'The same wood-pressed mustard oil in a food-grade tin. Suited to restaurants, caterers and joint families.',
    highlights: ['15 L tin', 'Wood pressed', 'Bulk value'], ingredients: 'Mustard seed oil.', usage: oilUsage, hsn: '1514', gst: 5,
    variants: [{ sku: 'DEMO-MUS-KG-15L', value: 15, unit: 'l', pack: 'tin', price: 3299, mrp: 3600, weight: 14700 }],
  },
  {
    key: 'cold-pressed-groundnut-oil', title: 'Cold-Pressed Groundnut Oil', titleHindi: 'मूंगफली का तेल', image: 'hero-groundnut', alt: 'Groundnuts beside a bottle of oil',
    use: 'food', method: 'cold-pressed', collections: ['cold-pressed-oils', 'everyday-cooking', 'deep-frying'],
    short: 'Nutty, golden groundnut oil pressed from bold peanuts without added heat.',
    description: 'A favourite across Gujarat and South India for its rich, nutty taste. Holds up well to deep frying and gives snacks a crisp finish.',
    highlights: ['Cold pressed', 'Nutty aroma', 'Good for frying'], ingredients: 'Groundnut oil.', usage: oilUsage, hsn: '1508', gst: 5,
    variants: [
      { sku: 'DEMO-GND-CP-1L', value: 1, unit: 'l', pack: 'bottle', price: 349, mrp: 399, weight: 1000 },
      { sku: 'DEMO-GND-CP-5L', value: 5, unit: 'l', pack: 'can', price: 1649, mrp: 1850, weight: 4900 },
    ],
  },
  {
    key: 'groundnut-oil-15l-tin', title: 'Groundnut Oil 15 L Tin', titleHindi: 'मूंगफली तेल 15 लीटर टिन', image: 'deep-frying', alt: 'Snacks deep frying in a kadhai',
    use: 'food', method: 'cold-pressed', collections: ['cold-pressed-oils', 'bulk-tins', 'deep-frying'],
    short: 'Cold-pressed groundnut oil in a 15 litre tin, made for frying in bulk.',
    description: 'For sweet shops, namkeen makers and festive frying. The same cold-pressed groundnut oil in a sealed, food-grade tin.',
    highlights: ['15 L tin', 'Cold pressed', 'High-heat frying'], ingredients: 'Groundnut oil.', usage: oilUsage, hsn: '1508', gst: 5,
    variants: [{ sku: 'DEMO-GND-CP-15L', value: 15, unit: 'l', pack: 'tin', price: 4799, mrp: 5200, weight: 14700 }],
  },
  {
    key: 'cold-pressed-sesame-oil', title: 'Cold-Pressed Sesame Oil', titleHindi: 'तिल का तेल', image: 'hero-sesame', alt: 'White sesame seeds and til oil',
    use: 'food', method: 'cold-pressed', collections: ['cold-pressed-oils', 'nut-seed-oils', 'everyday-cooking', 'puja-diya'],
    short: 'Light, aromatic til oil pressed from white sesame seeds.',
    description: 'A staple of South Indian cooking, from podi rice to tempering. Its gentle aroma also suits salad dressings.',
    highlights: ['Cold pressed', 'White sesame', 'Light aroma'], ingredients: 'Sesame seed oil.', usage: oilUsage, hsn: '1515', gst: 5,
    variants: [
      { sku: 'DEMO-SES-CP-500ML', value: 500, unit: 'ml', pack: 'bottle', price: 229, mrp: 260, weight: 520 },
      { sku: 'DEMO-SES-CP-1L', value: 1, unit: 'l', pack: 'bottle', price: 429, mrp: 480, weight: 1000 },
    ],
  },
  {
    key: 'black-sesame-oil', title: 'Black Sesame Oil', titleHindi: 'काले तिल का तेल', image: 'oil-pour', alt: 'Oil being poured from a bottle',
    use: 'food', method: 'cold-pressed', collections: ['nut-seed-oils'],
    short: 'Deep, toasty oil from black sesame seed, pressed in small batches.',
    description: 'Darker and more aromatic than white sesame oil. A finishing oil for noodles, chutneys and winter laddoos.',
    highlights: ['Small batch', 'Black sesame', 'Rich aroma'], ingredients: 'Black sesame seed oil.', usage: 'Use as a finishing oil or in low-heat cooking.', hsn: '1515', gst: 5,
    variants: [{ sku: 'DEMO-SES-BL-500ML', value: 500, unit: 'ml', pack: 'bottle', price: 259, mrp: 290, weight: 520 }],
  },
  {
    key: 'virgin-coconut-oil', title: 'Virgin Coconut Oil', titleHindi: 'नारियल तेल', image: 'hero-coconut', alt: 'Fresh coconut halves and coconut oil',
    use: 'food', method: 'cold-pressed', collections: ['cold-pressed-oils', 'hair-body-care'],
    short: 'Cold-pressed from fresh coconut milk for a clean, sweet coconut aroma.',
    description: 'Solidifies below about 24°C, which is natural. Use for Kerala-style curries, baking and stir-fries.',
    highlights: ['Cold pressed', 'From fresh coconut', 'Naturally solidifies'], ingredients: 'Coconut oil.', usage: 'Warm the bottle in water if solid. Use for cooking and baking.', hsn: '1513', gst: 5,
    variants: [
      { sku: 'DEMO-COC-VG-500ML', value: 500, unit: 'ml', pack: 'jar', price: 299, mrp: 340, weight: 560 },
      { sku: 'DEMO-COC-VG-1L', value: 1, unit: 'l', pack: 'jar', price: 549, mrp: 620, weight: 1050 },
    ],
  },
  {
    key: 'cold-pressed-sunflower-oil', title: 'Cold-Pressed Sunflower Oil', titleHindi: 'सूरजमुखी तेल', image: 'oil-bottles', alt: 'Bottles of golden cooking oil',
    use: 'food', method: 'cold-pressed', collections: ['cold-pressed-oils', 'everyday-cooking'],
    short: 'A light, neutral-tasting oil for everyday cooking and baking.',
    description: 'Pressed from sunflower seeds without added heat. Its mild flavour lets spices lead.',
    highlights: ['Cold pressed', 'Neutral taste', 'Everyday oil'], ingredients: 'Sunflower seed oil.', usage: oilUsage, hsn: '1512', gst: 5,
    variants: [{ sku: 'DEMO-SUN-CP-1L', value: 1, unit: 'l', pack: 'bottle', price: 299, mrp: 340, weight: 1000 }],
  },
  {
    key: 'cold-pressed-almond-oil', title: 'Cold-Pressed Almond Oil', titleHindi: 'बादाम का तेल', image: 'almonds', alt: 'A pile of whole almonds',
    use: 'food', method: 'cold-pressed', collections: ['nut-seed-oils', 'hair-body-care'],
    short: 'Delicate oil pressed from sweet almonds, in small bottles to keep it fresh.',
    description: 'A traditional addition to warm milk and halwa. Store away from light and use within a few months of opening.',
    highlights: ['Sweet almonds', 'Small batch', 'Cold pressed'], ingredients: 'Sweet almond oil.', usage: 'Add a few drops to milk, halwa or salads.', hsn: '1515', gst: 5,
    variants: [
      { sku: 'DEMO-ALM-CP-100ML', value: 100, unit: 'ml', pack: 'bottle', price: 199, mrp: 240, weight: 180 },
      { sku: 'DEMO-ALM-CP-250ML', value: 250, unit: 'ml', pack: 'bottle', price: 449, mrp: 520, weight: 330 },
    ],
  },
  {
    key: 'flaxseed-oil', title: 'Flaxseed (Alsi) Oil', titleHindi: 'अलसी का तेल', image: 'flaxseed', alt: 'Brown flax seeds',
    use: 'food', method: 'cold-pressed', collections: ['nut-seed-oils'],
    short: 'Nutty alsi oil for raw use, pressed cold and bottled in dark glass.',
    description: 'Best used raw: drizzle over dal, raita or salads rather than heating it.',
    highlights: ['Cold pressed', 'Dark glass bottle', 'For raw use'], ingredients: 'Flaxseed oil.', usage: 'Do not heat. Refrigerate after opening.', hsn: '1515', gst: 5,
    variants: [{ sku: 'DEMO-FLX-CP-250ML', value: 250, unit: 'ml', pack: 'bottle', price: 249, mrp: 290, weight: 330 }],
  },
  {
    key: 'kalonji-oil', title: 'Kalonji (Nigella) Oil', titleHindi: 'कलौंजी का तेल', image: 'spices-kitchen', alt: 'Whole spices in a kitchen',
    use: 'food', method: 'cold-pressed', collections: ['nut-seed-oils', 'pickles-achaar'],
    short: 'Peppery, aromatic oil pressed from nigella seeds.',
    description: 'A strong, slightly bitter oil used by the teaspoon. Stir into pickles or drizzle over flatbreads.',
    highlights: ['Nigella seed', 'Small bottle', 'Cold pressed'], ingredients: 'Nigella seed oil.', usage: 'Use in small amounts as a flavouring.', hsn: '1515', gst: 5,
    variants: [{ sku: 'DEMO-KAL-CP-100ML', value: 100, unit: 'ml', pack: 'bottle', price: 179, mrp: 210, weight: 180 }],
  },
  {
    key: 'a2-cow-ghee', title: 'A2 Desi Cow Ghee', titleHindi: 'देसी गाय का घी', image: 'ghee-jar', alt: 'Jar of grainy golden ghee',
    use: 'food', collections: ['desi-ghee', 'everyday-cooking', 'puja-diya'],
    short: 'Grainy, aromatic ghee made from the milk of desi cows.',
    description: 'Slow-cooked until golden for a nutty aroma and a soft, grainy texture. Spoon over rotis, dal and khichdi.',
    highlights: ['Desi cow milk', 'Grainy texture', 'Slow cooked'], ingredients: 'Ghee (from cow milk).', usage: 'Use for cooking, tempering and sweets.', hsn: '0405', gst: 12,
    variants: [
      { sku: 'DEMO-GHE-A2-500ML', value: 500, unit: 'ml', pack: 'jar', price: 849, mrp: 950, weight: 650 },
      { sku: 'DEMO-GHE-A2-1L', value: 1, unit: 'l', pack: 'jar', price: 1599, mrp: 1800, weight: 1200 },
    ],
  },
  {
    key: 'buffalo-ghee', title: 'Buffalo Ghee', titleHindi: 'भैंस का घी', image: 'tadka-cooking', alt: 'Tadka sizzling in a pan',
    use: 'food', collections: ['desi-ghee', 'deep-frying'],
    short: 'Rich, white buffalo ghee for sweets and festive cooking.',
    description: 'Buffalo milk gives a whiter, richer ghee. A favourite for halwa, laddoos and deep-fried sweets.',
    highlights: ['Buffalo milk', 'Rich taste', 'For sweets'], ingredients: 'Ghee (from buffalo milk).', usage: 'Use for cooking and sweets.', hsn: '0405', gst: 12,
    variants: [{ sku: 'DEMO-GHE-BF-1L', value: 1, unit: 'l', pack: 'tin', price: 999, mrp: 1150, weight: 1150 }],
  },
  {
    key: 'deepam-lamp-oil', title: 'Deepam Lamp Oil', titleHindi: 'दीपम तेल', image: 'diya', alt: 'A lit clay diya',
    use: 'other', collections: ['puja-diya'],
    short: 'A blended oil for lighting diyas and pooja lamps. Not for cooking.',
    description: 'Burns with a steady flame and little smoke. Made for daily pooja and festive lamps.',
    highlights: ['For diyas and lamps', 'Steady flame', 'Not for consumption'], ingredients: 'Blend of sesame and other vegetable oils.', usage: 'For lighting lamps only. Do not consume.', hsn: '1518', gst: 18,
    variants: [{ sku: 'DEMO-LMP-1L', value: 1, unit: 'l', pack: 'bottle', price: 199, mrp: 230, weight: 1000 }],
  },
  {
    key: 'herbal-hair-oil', title: 'Herbal Hair Oil', titleHindi: 'हर्बल बालों का तेल', image: 'hair-oil', alt: 'Bottle of hair oil with herbs',
    use: 'external', collections: ['hair-body-care'],
    short: 'Coconut and sesame oil infused with traditional herbs, for a weekly champi.',
    description: 'Warm slightly and massage into the scalp. Leave for an hour or overnight, then wash. For external use only.',
    highlights: ['Herb infused', 'For champi', 'External use'], ingredients: 'Coconut oil, sesame oil, bhringraj, amla, curry leaf.', usage: 'For external use only. Patch test before first use.', hsn: '3305', gst: 18,
    variants: [{ sku: 'DEMO-HAIR-200ML', value: 200, unit: 'ml', pack: 'bottle', price: 249, mrp: 299, weight: 260 }],
  },
  {
    key: 'mustard-massage-oil', title: 'Mustard Massage Oil', titleHindi: 'सरसों मालिश तेल', image: 'oil-bubbles', alt: 'Close-up of golden oil',
    use: 'external', method: 'wood-pressed', collections: ['hair-body-care', 'mustard-oil'],
    short: 'Warming mustard oil for traditional body massage. For external use only.',
    description: 'A time-honoured winter massage oil. Warm gently before use.',
    highlights: ['Warming', 'Wood pressed', 'External use'], ingredients: 'Mustard seed oil.', usage: 'For external use only. Patch test before first use.', hsn: '1514', gst: 5,
    variants: [{ sku: 'DEMO-MUS-MSG-500ML', value: 500, unit: 'ml', pack: 'bottle', price: 179, mrp: 210, weight: 520 }],
  },
  {
    key: 'kitchen-essentials-gift-box', title: 'Kitchen Essentials Gift Box', titleHindi: 'रसोई उपहार बॉक्स', image: 'gift-hamper', alt: 'A wrapped gift hamper',
    use: 'food', collections: ['gift-packs'],
    short: 'Mustard oil, groundnut oil and desi ghee in one gift box.',
    description: 'A thoughtful housewarming or Diwali gift: our three kitchen staples, packed together.',
    highlights: ['Three products', 'Gift ready', 'Kitchen staples'], ingredients: 'See individual products.', usage: 'See individual products.', hsn: '1514', gst: 5,
    variants: [{ sku: 'DEMO-GIFT-KIT', value: 1, unit: 'pieces', pack: 'box', price: 1399, mrp: 1599, weight: 2900, label: 'Gift box of 3' }],
    bundle: [
      { product: 'kachi-ghani-mustard-oil', sku: 'DEMO-MUS-KG-1L', quantity: 1 },
      { product: 'cold-pressed-groundnut-oil', sku: 'DEMO-GND-CP-1L', quantity: 1 },
      { product: 'a2-cow-ghee', sku: 'DEMO-GHE-A2-500ML', quantity: 1 },
    ],
  },
  {
    key: 'festive-ghee-hamper', title: 'Festive Ghee & Oil Hamper', titleHindi: 'त्योहार हैम्पर', image: 'mustard-seeds', alt: 'Mustard seeds in a wooden bowl',
    use: 'food', collections: ['gift-packs', 'desi-ghee'],
    short: 'Desi ghee, sesame oil and almond oil in a festive hamper.',
    description: 'For festivals and weddings: ghee for sweets, sesame oil for cooking and almond oil for a little indulgence.',
    highlights: ['Three products', 'Festive packing', 'Gift ready'], ingredients: 'See individual products.', usage: 'See individual products.', hsn: '0405', gst: 12,
    variants: [{ sku: 'DEMO-GIFT-FEST', value: 1, unit: 'pieces', pack: 'box', price: 1499, mrp: 1699, weight: 1600, label: 'Hamper of 3' }],
    bundle: [
      { product: 'a2-cow-ghee', sku: 'DEMO-GHE-A2-500ML', quantity: 1 },
      { product: 'cold-pressed-sesame-oil', sku: 'DEMO-SES-CP-500ML', quantity: 1 },
      { product: 'cold-pressed-almond-oil', sku: 'DEMO-ALM-CP-100ML', quantity: 1 },
    ],
  },
]
