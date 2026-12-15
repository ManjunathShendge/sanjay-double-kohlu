import fs from 'node:fs'
import path from 'node:path'
import { getCliClient } from 'sanity/cli'

import { apiVersion } from '../src/sanity/env'

/**
 * Five starter articles for the journal, with covers from /public/images.
 * Run: npm run content:seed-posts (dry run), then add `-- --apply` to write.
 * Re-running replaces these five posts and leaves every other post alone.
 * Food rules: no health claims; cooking, tradition and storage only.
 */

let counter = 0
const k = () => `k${(counter++).toString(36)}${Math.random().toString(36).slice(2, 7)}`

type Span = string | { text: string; bold: true }
function block(style: 'normal' | 'h2' | 'h3' | 'blockquote', parts: Span[], listItem?: 'bullet' | 'number') {
  return {
    _type: 'block',
    _key: k(),
    style,
    markDefs: [],
    children: parts.map((part) => typeof part === 'string'
      ? { _type: 'span', _key: k(), text: part, marks: [] }
      : { _type: 'span', _key: k(), text: part.text, marks: ['strong'] }),
    ...(listItem ? { listItem, level: 1 } : {}),
  }
}
const p = (...parts: Span[]) => block('normal', parts)
const h2 = (text: string) => block('h2', [text])
const quote = (text: string) => block('blockquote', [text])
const li = (...parts: Span[]) => block('normal', parts, 'bullet')
const step = (...parts: Span[]) => block('normal', parts, 'number')
const b = (text: string) => ({ text, bold: true as const })

const posts = [
  {
    slug: 'what-is-kachi-ghani-mustard-oil',
    title: 'What Is Kachi Ghani Mustard Oil? A Guide to the Kohlu Way',
    publishedAt: '2026-11-08T09:00:00+05:30',
    image: 'mustard-seeds.jpg',
    alt: 'Mustard seeds, close up',
    excerpt: 'Kachi ghani is the oldest way of making mustard oil in India. Here is what the words mean, how a kohlu works and why the oil tastes the way it does.',
    body: [
      p('Walk into almost any North Indian kitchen and you will find a bottle of mustard oil within reach of the stove. Most of the time, the label on that bottle says ', b('kachi ghani'), '. It is a phrase that is easy to read past, but it describes exactly how the oil was made.'),
      h2('What “kachi ghani” means'),
      p('In Hindi, ', b('ghani'), ' is the press used to crush oilseeds, and ', b('kachi'), ' means raw. Kachi ghani oil is pressed from raw mustard seeds, slowly, without first roasting them and without using heat or chemical solvents to pull more oil out of the seed.'),
      p('The traditional press is the ', b('kohlu'), ': a heavy pestle that turns slowly inside a mortar, grinding the seeds until the oil runs out. The process is unhurried by design. Pressing slowly keeps the seeds cool, and that is what keeps the character of the oil intact.'),
      h2('Why it tastes so sharp'),
      p('Kachi ghani mustard oil has a sharp, nose-tingling pungency. That bite comes from the mustard seed itself: when the seeds are crushed, compounds in them combine to form allyl isothiocyanate, the same family of compounds that gives wasabi and horseradish their kick. Slow pressing keeps it in the oil.'),
      quote('The pungency is not a flaw to be refined away. It is the flavour a tadka, an achaar or a fish fry is built on.'),
      h2('What a good bottle looks like'),
      li(b('Colour: '), 'a natural, deep golden yellow rather than a pale, uniform one.'),
      li(b('Aroma: '), 'a strong, sharp mustard smell the moment you open the cap.'),
      li(b('Label: '), 'the words kachi ghani or cold-pressed, and no mention of refining, bleaching or deodorising.'),
      h2('How we make ours'),
      p('At Sanjay Kohlu Wale India Private Limited, seeds are bought from growers each season and crushed slowly in our double kohlu. The oil is never refined, bleached or deodorised, and every batch is checked for purity and taste before it is sealed. It is the old way, and we think it is still the best one.'),
    ],
  },
  {
    slug: 'cold-pressed-vs-refined-oil',
    title: 'Cold-Pressed vs Refined Oil: What Actually Changes',
    publishedAt: '2026-11-15T09:00:00+05:30',
    image: 'oil-pour.jpg',
    alt: 'Golden oil pouring in a slow stream',
    excerpt: 'Both start as seeds and both end up in a bottle. What happens in between decides how the oil looks, smells and cooks.',
    body: [
      p('Stand in the oil aisle and you will see two very different kinds of bottle: deep golden oils that smell of the seed they came from, and pale, almost odourless ones. The difference is not the seed. It is what happens after the seed is crushed.'),
      h2('How cold-pressed oil is made'),
      p('Cold-pressed oil, called kachi ghani for mustard oil, is pressed mechanically. Seeds are crushed slowly in a press such as a kohlu, the oil is collected, allowed to settle and bottled. Nothing is added to it and nothing is taken out beyond the solid seed cake.'),
      h2('How refined oil is made'),
      p('Refined oil usually goes through several industrial steps. The oil is typically extracted with heat and a chemical solvent, which gets more oil from each seed. It is then refined to remove impurities, bleached to lighten its colour and deodorised with high heat to remove its smell and taste.'),
      h2('Side by side'),
      li(b('Colour: '), 'cold-pressed oil keeps its natural colour; refined oil is pale and uniform.'),
      li(b('Aroma and taste: '), 'cold-pressed oil tastes of the seed; refined oil is made to be neutral.'),
      li(b('In the kitchen: '), 'cold-pressed oil brings its own flavour to a dish; refined oil stays in the background.'),
      h2('Which should you use?'),
      p('It depends on what you are cooking. When the oil is part of the flavour, as in a mustard-oil tadka, a Bengali fish curry or an achaar, a cold-pressed oil gives the dish its familiar taste. When you want an oil that disappears, a neutral oil does that job.'),
      p('Our oils are pressed in a double kohlu and bottled as pressed: never refined, bleached or deodorised.'),
    ],
  },
  {
    slug: 'how-to-temper-mustard-oil-for-tadka',
    title: 'How to Temper Mustard Oil for the Perfect Tadka',
    publishedAt: '2026-11-22T09:00:00+05:30',
    image: 'tadka-cooking.jpg',
    alt: 'Spices tempering in hot oil',
    excerpt: 'Why cooks heat mustard oil until it just smokes, and a simple, step-by-step tadka that brings out its best.',
    body: [
      p('Ask a grandmother from Punjab, Bihar or Bengal how to cook with mustard oil and the first instruction is almost always the same: heat it until it smokes. It is one of the oldest habits in the Indian kitchen, and there is a good reason for it.'),
      h2('Why the oil is heated first'),
      p('Raw kachi ghani mustard oil is sharp and pungent. Heating it until it just begins to smoke mellows that raw bite while keeping the oil’s warm mustard flavour: ', b('the raw edge goes, the character stays.')),
      h2('A simple everyday tadka'),
      step('Heat 2 tablespoons of kachi ghani mustard oil in a kadai or tadka pan over medium-high heat.'),
      step('Watch for the first wisps of smoke and for the oil to turn a shade paler. Take the pan off the heat for about 30 seconds so it settles.'),
      step('Return to medium heat and add ½ teaspoon cumin or mustard seeds. Let them crackle.'),
      step('Add a pinch of hing, 2 dried red chillies and a few curry leaves, if you like. Stir for a few seconds.'),
      step('Pour the sizzling tadka over dal, kadhi or sabzi, and cover the dish for a minute to trap the aroma.'),
      h2('A few tips'),
      li('Use medium heat after the first smoke so the spices crackle without burning.'),
      li('Keep your spices measured and ready before you start; a tadka moves quickly.'),
      li('Do not reuse oil that has darkened or smells burnt.'),
      quote('A good tadka is about timing: hot enough to wake the spices, never so hot that they turn bitter.'),
    ],
  },
  {
    slug: 'punjabi-aam-ka-achaar-recipe',
    title: 'Punjabi Aam ka Achaar with Kachi Ghani Mustard Oil',
    publishedAt: '2026-11-29T09:00:00+05:30',
    image: 'pickles.jpg',
    alt: 'Homemade achaar in jars',
    excerpt: 'A classic raw mango pickle the way it is made at home: mustard and fenugreek, a few days in the sun and plenty of mustard oil.',
    body: [
      p('Every summer, kitchens across North India fill with the smell of raw mango, fenugreek and mustard oil. Aam ka achaar is one of the country’s oldest preserved foods, and kachi ghani mustard oil is the traditional base for it.'),
      h2('Ingredients'),
      li('1 kg firm raw green mangoes'),
      li('50 g salt'),
      li('1 tablespoon turmeric powder'),
      li('2 tablespoons red chilli powder (adjust to taste)'),
      li('3 tablespoons mustard seeds and 2 tablespoons fenugreek (methi) seeds, coarsely ground'),
      li('1 tablespoon nigella (kalonji) and 2 tablespoons fennel (saunf) seeds'),
      li('½ teaspoon hing'),
      li('About 400–500 ml kachi ghani mustard oil'),
      h2('Method'),
      step('Wash the mangoes and dry them completely; any water can spoil the pickle. Cut them into pieces, keeping the seed shell if you like.'),
      step('Toss the pieces with salt and turmeric, spread on a clean cloth and dry in the sun for a few hours.'),
      step('Heat the mustard oil until it just smokes, then let it cool completely.'),
      step('Mix the ground mustard and fenugreek, nigella, fennel, chilli powder and hing with a little of the cooled oil, then coat the mango pieces well.'),
      step('Pack into a clean, dry glass jar and pour in enough oil to cover the mango completely.'),
      step('Cover the jar with a muslin cloth and keep it in the sun for 3 to 4 days, shaking it once a day.'),
      h2('Keeping it well'),
      p('Always use a dry spoon, and keep a layer of oil above the pickle so the mango stays covered. Stored in a cool, dry place, a well-made achaar keeps through the season.'),
    ],
  },
  {
    slug: 'how-to-store-cold-pressed-oil-and-ghee',
    title: 'How to Store Cold-Pressed Oils and Desi Ghee',
    publishedAt: '2026-12-04T09:00:00+05:30',
    image: 'oil-bottles.jpg',
    alt: 'Glass bottles of cold-pressed oil',
    excerpt: 'Simple habits that keep cold-pressed oil and desi ghee tasting the way they did on the day you opened them.',
    body: [
      p('Cold-pressed oils and desi ghee carry the flavour of the seed and the milk they came from. A little care in how you store them keeps that flavour fresh until the last spoonful.'),
      h2('The four things oil does not like'),
      li(b('Light: '), 'keep bottles in a cupboard, not on a sunny windowsill.'),
      li(b('Heat: '), 'store them away from the stove and the oven, even if that is less convenient.'),
      li(b('Air: '), 'close the cap tightly after every use.'),
      li(b('Water: '), 'use a dry spoon or pour directly; moisture shortens shelf life.'),
      h2('Big packs, small bottles'),
      p('If you buy a 5 L or 15 L tin, decant a week’s worth into a small bottle for the kitchen and keep the tin sealed in a cool, dark place. The oil you are not using stays untouched.'),
      h2('Desi ghee'),
      p('Ghee keeps well at room temperature in a clean, airtight jar. Always use a dry spoon, and keep the jar away from the heat of the stove. It is normal for ghee to look grainy or partly solid in cooler weather.'),
      h2('Read the label'),
      p('Every pack carries its own storage instructions and best-before date. Follow those first. They are written for that product.'),
    ],
  },
]

async function main() {
  const apply = process.argv.includes('--apply')
  const client = getCliClient({ apiVersion }).withConfig({ useCdn: false })
  console.log(`${apply ? 'Writing' : 'Dry run:'} ${posts.length} posts`)
  if (!apply) {
    for (const post of posts) console.log(`- ${post.title} (/blog/${post.slug})`)
    console.log('Add -- --apply to write them.')
    return
  }
  for (const post of posts) {
    const file = path.join(process.cwd(), 'public', 'images', post.image)
    const asset = await client.assets.upload('image', fs.createReadStream(file), { filename: post.image })
    await client.createOrReplace({
      _id: `post-${post.slug}`,
      _type: 'post',
      title: post.title,
      slug: { _type: 'slug', current: post.slug },
      publishedAt: post.publishedAt,
      excerpt: post.excerpt,
      coverImage: { _type: 'image', asset: { _type: 'reference', _ref: asset._id }, alt: post.alt },
      body: post.body,
    })
    console.log(`✓ ${post.title}`)
  }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1 })
