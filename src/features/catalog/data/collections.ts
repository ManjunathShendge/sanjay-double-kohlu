import type { CatalogCollection } from '../model'

// Static editorial records. Adding a record creates a collection route; no new JSX.
export const catalogCollections: CatalogCollection[] = [
  { id: 'wood-pressed-oils', slug: 'wood-pressed-oils', title: 'Wood-Pressed Oils', eyebrow: 'The kohlu tradition', description: 'Distinctive seeds, nuts and botanicals, brought together through the tradition of the wooden press.', image: { src: '/images/oil-pour.jpg', alt: 'Golden oil pouring from a bottle' }, showInNavigation: true },
  { id: 'seed-oils', slug: 'seed-oils', title: 'Seed Oils', eyebrow: 'Small seeds. Distinctive character.', description: 'Explore white sesame, flaxseed and nigella oils. Choose the seed, then the pack that suits you.', image: { src: '/images/hero-sesame.jpg', alt: 'Sesame seeds' }, showInNavigation: true },
  { id: 'nut-oils', slug: 'nut-oils', title: 'Nut Oils', eyebrow: 'A considered selection', description: 'Discover Gurbandi almond, Mamra almond and walnut oils, with their own character and a choice of sizes.', image: { src: '/images/almonds.jpg', alt: 'A close study of almonds' }, showInNavigation: true },
  { id: 'botanical-oils', slug: 'botanical-oils', title: 'Botanical Oils', eyebrow: 'Beyond the familiar', description: 'Our neem and castor oil selection. Explore individual products and check their labels for intended use.', image: { src: '/images/oil-bottles.jpg', alt: 'An arrangement of glass oil bottles' }, showInNavigation: true },
  ...[
    ['mustard-oil', 'Mustard Oil', 'hero-oil-jar'], ['desi-ghee', 'Desi Ghee', 'ghee-jar'],
    ['cold-pressed-oils', 'Cold-Pressed Oils', 'oil-bottles'], ['groundnut-oil', 'Groundnut Oil', 'hero-groundnut'],
    ['til-oil', 'Til (Sesame) Oil', 'hero-sesame'], ['coconut-oil', 'Coconut Oil', 'hero-coconut'],
    ['speciality-oils', 'Speciality Oils', 'almonds'], ['bulk', 'Bulk & Tins', 'oil-mill'],
    ['gifting', 'Gift Packs', 'gift-hamper'], ['deals', 'Offers', 'oil-bottles'], ['bestsellers', 'Bestsellers', 'oil-bottles'],
    ['everyday-cooking', 'Everyday Cooking', 'tadka-cooking'], ['deep-frying', 'Deep Frying', 'deep-frying'],
    ['pickles-achaar', 'Pickles & Achaar', 'pickles'], ['hair-body-care', 'Hair & Body Care', 'hair-oil'], ['puja-diya', 'Puja & Diya', 'diya'],
  ].map(([slug, title, image]) => ({ id: slug, slug, title, description: `Explore the ${title.toLowerCase()} collection from Sanjay Kohlu Wale India Private Limited.`, image: { src: `/images/${image}.jpg`, alt: `${title} — editorial photograph` }, showInNavigation: slug === 'desi-ghee' || slug === 'gifting' })),
]

export const allProductsCollection: CatalogCollection = {
  id: 'all', slug: 'all', title: 'Shop All', eyebrow: 'The complete collection',
  description: 'Explore our collection, discover something distinctive, and choose the pack that suits you.',
  image: { src: '/images/oil-pour.jpg', alt: 'Golden oil pouring in a fine stream' },
}
