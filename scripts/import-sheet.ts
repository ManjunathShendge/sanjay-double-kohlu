// Imports a products or collections CSV with the same rules as Studio > Import sheet.
// Dry run by default; --apply writes everything in one transaction.
// Image URLs are not downloaded here; add photos in Studio or through the Studio import.
// --replace-drafts publishes over drafts left by an earlier draft import, instead of
// keeping them as drafts; complete items are published and their drafts removed.
//   npm run catalog:import-sheet -- collection docs/import/collections.csv --publish
//   npm run catalog:import-sheet -- product docs/import/products.csv --publish --apply
import { readFileSync } from 'node:fs'

import { getCliClient } from 'sanity/cli'

import { apiVersion } from '../src/sanity/env'
import { parseCsv } from '../src/sanity/import/csv'
import { loadExisting } from '../src/sanity/import/existing'
import { planHasErrors, planImport } from '../src/sanity/import/plan'
import type { SheetKind } from '../src/sanity/import/sheet-format'

async function main() {
  const args = process.argv.slice(2)
  const [kind, file] = args.filter((arg) => !arg.startsWith('--'))
  if ((kind !== 'product' && kind !== 'collection') || !file) {
    throw new Error('Usage: import-sheet <product|collection> <file.csv> [--publish [--replace-drafts]] [--apply]')
  }
  const mode = args.includes('--publish') ? 'publish' : 'draft'
  const apply = args.includes('--apply')
  const replaceDrafts = mode === 'publish' && args.includes('--replace-drafts')
  const client = getCliClient({ apiVersion }).withConfig({ useCdn: false, perspective: 'raw' })
  if (!client.config().token) throw new Error('Sanity login is required. Run npm exec -- sanity login, then retry.')

  const table = parseCsv(readFileSync(file, 'utf8'))
  const existing = await loadExisting(client, kind as SheetKind, [])
  // Treat each draft as the current version, so the planner publishes it when complete.
  const promoted = new Set<string>()
  if (replaceDrafts) {
    const drafts = existing.documents.filter((doc) => doc._id.startsWith('drafts.'))
    const draftIds = new Set(drafts.map((doc) => doc._id.slice('drafts.'.length)))
    existing.documents = [
      ...existing.documents.filter((doc) => !doc._id.startsWith('drafts.') && !draftIds.has(doc._id)),
      ...drafts.map((doc) => ({ ...doc, _id: doc._id.slice('drafts.'.length) })),
    ]
    for (const id of draftIds) promoted.add(id)
  }
  const plan = planImport(kind as SheetKind, table, existing, { mode })
  const publishesDraft = (doc: (typeof plan.documents)[number]) => doc.target === 'published' && promoted.has(doc.document._id)

  for (const error of plan.sheetErrors) console.log(`SHEET ERROR: ${error}`)
  if (plan.ignoredHeaders.length) console.log(`Ignored columns: ${plan.ignoredHeaders.join(', ')}`)
  const count = (pick: (doc: (typeof plan.documents)[number]) => boolean) => plan.documents.filter(pick).length
  for (const doc of plan.documents) {
    for (const error of doc.errors) console.log(`ERROR ${doc.title} (rows ${doc.rows.join(', ')}): ${error}`)
    if (doc.target === 'draft' && mode === 'publish') console.log(`DRAFT ONLY ${doc.title}: missing ${doc.missing.join(', ') || 'has unsaved Studio edits'}`)
  }
  console.log(`${plan.documents.length} ${kind}s: ${count((d) => d.action === 'create')} new, ${count((d) => d.action === 'update')} updated, ` +
    `${count((d) => d.action === 'unchanged')} unchanged; ${count((d) => d.target === 'published')} published, ${count((d) => d.target === 'draft')} drafts.`)
  if (replaceDrafts) console.log(`${count(publishesDraft)} drafts will be published.`)

  if (planHasErrors(plan)) throw new Error('Nothing was imported. Fix the errors above and retry.')
  const changes = plan.documents.filter((doc) => doc.action !== 'unchanged' || publishesDraft(doc))
  if (!apply) return console.log('Dry run: nothing was written. Add --apply to import.')
  if (!changes.length) return console.log('Nothing to write.')

  const transaction = client.transaction()
  for (const doc of changes) {
    transaction.createOrReplace(doc.document)
    if (publishesDraft(doc)) transaction.delete(`drafts.${doc.document._id}`)
  }
  await transaction.commit({ visibility: 'sync' })
  console.log(`Wrote ${changes.length} ${kind}s.`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Sheet import failed.')
  process.exitCode = 1
})
