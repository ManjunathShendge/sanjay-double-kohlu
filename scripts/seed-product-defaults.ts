import { getCliClient } from 'sanity/cli'

import { apiVersion } from '../src/sanity/env'

/**
 * Site settings > Product defaults: the declarations every product shares, as confirmed
 * by the client on 15 Dec 2026. A product's own value still wins, so only products that
 * differ (ghee's HSN code 0405) set their own.
 *
 * Not set here on purpose:
 * - HSN code: differs by oil, so each product sets its own.
 * - FSSAI licence: the application for the new company is pending. Add it in
 *   Site settings once issued.
 *
 * Consumer care is built from the support phone and email already in Site settings.
 * Dry run by default; pass --apply to write.
 */

const NAME = 'Sanjay Kohlu Wale India Private Limited'
const ADDRESS = '4/1750, Mahabir Block, Bhola Nath Nagar, Shahdara, Delhi 110032, India'

const defaults = {
  manufacturerName: NAME,
  manufacturerAddress: ADDRESS,
  countryOfOrigin: 'India',
  gstRatePercent: 5,
  shelfLifeMonths: 12,
  // Traditional manual kohlu pressing, which the store lists as wood pressed (kachi ghani).
  extractionMethod: 'wood-pressed',
  storageInstructions: 'Store in a dry, moisture-free place in a sealed container, away from direct sunlight.',
}

const client = getCliClient({ apiVersion })
const apply = process.argv.includes('--apply')

async function main() {
  const settings = await client.fetch<{ supportEmail?: string; phoneNumbers?: string[]; productDefaults?: Record<string, unknown> } | null>(
    `*[_id == "siteSettings"][0]{supportEmail, phoneNumbers, productDefaults}`,
  )
  if (!settings) throw new Error('Site settings do not exist yet. Run scripts/seed-store-pages.ts first.')

  const phone = settings.phoneNumbers?.[0]
  const email = settings.supportEmail
  if (!phone || !email) throw new Error('Add a support phone number and email in Site settings first; consumer care uses them.')
  const productDefaults = { ...settings.productDefaults, ...defaults, consumerCare: `${NAME}, ${ADDRESS}. Phone: ${phone}. Email: ${email}` }

  console.log('Current:', JSON.stringify(settings.productDefaults ?? {}, null, 2))
  console.log('New:', JSON.stringify(productDefaults, null, 2))
  if (!apply) return console.log('\nDry run. Pass --apply to write.')

  // Published document only; an open Studio draft of Site settings would hide this, so report it.
  await client.patch('siteSettings').set({ productDefaults }).commit()
  const draft = await client.fetch<string | null>(`*[_id == "drafts.siteSettings"][0]._id`, {}, { perspective: 'raw' })
  console.log(draft ? '\nSaved. Note: Site settings has unpublished Studio edits; publish or discard them in Studio.' : '\nSaved.')
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
