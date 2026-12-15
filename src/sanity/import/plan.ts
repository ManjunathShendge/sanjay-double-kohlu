// Turns an uploaded sheet into a reviewed import plan: one full document per
// product or collection, merged onto what is already in Sanity. Pure functions
// only, so the Studio tool and the tests share exactly the same rules.
//
// Safety rules, which the Studio column guide repeats to editors:
// - A blank cell never clears anything; it keeps the current value.
// - Sizes are matched by SKU. Sizes missing from the sheet are kept.
// - Collections, delivery zones and images are only ever added.
// - Pending Studio edits (a draft) are never overwritten by a publish.
import { missingDeclarations, type ProductDefaults } from '../productDefaults'
import { LIST_SEPARATOR, normalizeHeader, sheetColumns, type SheetColumn, type SheetKind } from './sheet-format'

export type ImportMode = 'draft' | 'publish'

interface Ref { _type: 'reference'; _ref: string; _key: string; _weak?: boolean; _strengthenOnPublish?: { type: string } }
interface ImageValue { _type: 'image'; _key?: string; asset?: { _type: 'reference'; _ref: string }; alt?: string; [key: string]: unknown }
interface Block { _type: string; children?: { text?: string }[]; [key: string]: unknown }
interface Variant {
  _type: 'productVariant'; _key: string; sku?: string; label?: string
  netQuantity?: { value?: number; unit?: string }; packType?: string; mrp?: number; price?: number
  shippingWeightGrams?: number; listedWeightGrams?: number; packingCharge?: string; barcode?: string; isActive?: boolean
  [key: string]: unknown
}
export interface SanityDoc {
  _id: string; _type: string; title?: string; slug?: { _type?: 'slug'; current?: string }
  [key: string]: unknown
}

export interface ExistingData {
  /** Every product or collection, drafts included (raw perspective). */
  documents: SanityDoc[]
  collections: { _id: string; title?: string; slug?: string }[]
  zones: { _id: string; name?: string }[]
  /** Image URL → asset ID for URLs that were already uploaded. */
  images: Map<string, string>
  /** Site settings > Product defaults, and the store FSSAI number used for food. */
  defaults?: ProductDefaults | null
  storeFssai?: string | null
}

export interface PlanOptions {
  mode: ImportMode
  /** True once images have been uploaded: a URL with no asset then failed to download. */
  imagesResolved?: boolean
  newId?: () => string
  newKey?: () => string
}

export interface PlannedDocument {
  slug: string
  title: string
  rows: number[]
  action: 'create' | 'update' | 'unchanged'
  target: 'draft' | 'published'
  errors: string[]
  warnings: string[]
  /** Fields still needed before the Studio will let this be published. */
  missing: string[]
  /** Image URLs that still need downloading. */
  pendingImages: string[]
  document: SanityDoc
}

export interface ImportPlan {
  kind: SheetKind
  documents: PlannedDocument[]
  sheetErrors: string[]
  ignoredHeaders: string[]
}

interface Row { line: number; cells: Record<string, string> }

const randomKey = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12)
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const SKU = /^[A-Z0-9-]+$/

export function slugify(text: string) {
  return text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 96)
}

const baseId = (id: string) => id.replace(/^drafts\./, '')
const isVersion = (id: string) => id.startsWith('versions.')
const splitList = (text: string) => text.split(LIST_SEPARATOR).map((item) => item.trim()).filter(Boolean)
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))

/** Key-order-independent JSON, used to tell whether an import changes anything. */
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).filter((k) => !['_rev', '_createdAt', '_updatedAt', '_id'].includes(k)).sort()
      .map((k) => `${JSON.stringify(k)}:${stable((value as Record<string, unknown>)[k])}`).join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

function withoutSystemFields(doc: SanityDoc): SanityDoc {
  const { _rev, _createdAt, _updatedAt, ...rest } = doc
  void _rev; void _createdAt; void _updatedAt
  return rest
}

// ---------------------------------------------------------------- cell parsing

class CellError extends Error {}

function parseNumber(text: string, header: string, { integer = false, decimals = 2 } = {}) {
  const cleaned = text.replace(/[₹,\s]|rs\.?|inr/gi, '').replace(/%$/, '')
  const value = Number(cleaned)
  if (cleaned === '' || !Number.isFinite(value)) throw new CellError(`${header} must be a number, not "${text}".`)
  if (integer && !Number.isInteger(value)) throw new CellError(`${header} must be a whole number, not "${text}".`)
  if (!integer && Math.round(value * 10 ** decimals) !== value * 10 ** decimals) {
    throw new CellError(`${header} can have at most ${decimals} decimal places.`)
  }
  return value
}

function parsePositive(text: string, header: string, integer = false) {
  const value = parseNumber(text, header, { integer })
  if (value <= 0) throw new CellError(`${header} must be more than 0.`)
  return value
}

function parseChoice(text: string, header: string, choices: Record<string, string>) {
  const value = choices[normalizeHeader(text)]
  if (!value) {
    const allowed = [...new Set(Object.values(choices))].join(', ')
    throw new CellError(`${header} must be one of ${allowed}, not "${text}".`)
  }
  return value
}

function parseYesNo(text: string, header: string) {
  return parseChoice(text, header, { yes: 'yes', y: 'yes', true: 'yes', '1': 'yes', no: 'no', n: 'no', false: 'no', '0': 'no' }) === 'yes'
}

function parseUrl(text: string) {
  try {
    const url = new URL(text)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.href
  } catch { /* reported below */ }
  throw new CellError(`"${text}" is not a web link starting with https://.`)
}

const choices = {
  unit: { ml: 'ml', l: 'l', ltr: 'l', litre: 'l', liter: 'l', litres: 'l', g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g', kg: 'kg', kgs: 'kg', kilogram: 'kg', pieces: 'pieces', piece: 'pieces', pcs: 'pieces', pc: 'pieces' },
  packType: { bottle: 'bottle', jar: 'jar', pouch: 'pouch', can: 'can', tin: 'tin', box: 'box' },
  packingCharge: { included: 'included', unconfirmed: 'unconfirmed', needsconfirmation: 'unconfirmed' },
  intendedUse: { food: 'food', external: 'external', externaluseonly: 'external', other: 'other' },
  extractionMethod: { coldpressed: 'cold-pressed', woodpressed: 'wood-pressed', kachighani: 'wood-pressed', woodpressedkachighani: 'wood-pressed', expellerpressed: 'expeller-pressed', refined: 'refined' },
  gst: { '0': '0', '5': '5', '12': '12', '18': '18', '28': '28' },
  collectionKind: { category: 'category', need: 'need', shopbyneed: 'need', campaign: 'campaign' },
} satisfies Record<string, Record<string, string>>

function textToBlocks(text: string, newKey: () => string) {
  return paragraphs(text).map((paragraph) => ({
    _type: 'block', _key: newKey(), style: 'normal', markDefs: [],
    children: [{ _type: 'span', _key: newKey(), text: paragraph, marks: [] }],
  }))
}

const paragraphs = (text: string) =>
  text.split(/\r?\n\s*\r?\n/).map((p) => p.replace(/\s*\r?\n\s*/g, ' ').trim()).filter(Boolean)

const blocksToText = (blocks: Block[] | undefined) =>
  (blocks ?? []).filter((b) => b._type === 'block').map((b) => (b.children ?? []).map((c) => c.text ?? '').join(''))

// ------------------------------------------------------------------ the sheet

function readSheet(kind: SheetKind, table: string[][]) {
  const sheetErrors: string[] = []
  const ignoredHeaders: string[] = []
  const columns = sheetColumns[kind]
  const byHeader = new Map(columns.map((column) => [normalizeHeader(column.header), column]))
  const [headerRow = [], ...dataRows] = table
  const indexes: { index: number; column: SheetColumn }[] = []
  const seen = new Set<string>()

  headerRow.forEach((header, index) => {
    if (!header.trim()) return
    const column = byHeader.get(normalizeHeader(header))
    if (!column) return void ignoredHeaders.push(header.trim())
    if (seen.has(column.key)) sheetErrors.push(`The column "${column.header}" appears twice.`)
    seen.add(column.key)
    indexes.push({ index, column })
  })

  if (!seen.has('slug') && !seen.has('title')) {
    sheetErrors.push(`The sheet needs a "${columns[0].header}" or "Name" column. Check that the first row holds the column headings.`)
  }
  if (kind === 'product' && !seen.has('sku')) sheetErrors.push('The sheet needs a "SKU" column.')
  if (dataRows.length === 0) sheetErrors.push('The sheet has headings but no rows to import.')
  if (table.some((row) => row.some((cell) => cell.includes('�')))) {
    sheetErrors.push('Some text could not be read. In Excel, save as "CSV UTF-8 (Comma delimited)"; in Google Sheets, use File > Download > CSV.')
  }

  const rows: Row[] = dataRows.map((cells, i) => ({
    line: i + 2,
    cells: Object.fromEntries(indexes.map(({ index, column }) => [column.key, (cells[index] ?? '').trim()])),
  }))
  return { rows, sheetErrors, ignoredHeaders }
}

/**
 * Groups rows into one product or collection each. Rows without a slug that
 * share a Name are one item: `existingSlug` matches them to something already
 * in the catalog, and otherwise the slug is made from the Name.
 */
function groupRows(rows: Row[], sheetErrors: string[], existingSlug: (rows: Row[]) => string | null | undefined) {
  const groups = new Map<string, Row[]>()
  const add = (slug: string, row: Row) => groups.set(slug, [...(groups.get(slug) ?? []), row])
  const byName = new Map<string, Row[]>()

  for (const row of rows) {
    const given = row.cells.slug ?? ''
    if (given) {
      if (SLUG.test(given)) add(given, row)
      else sheetErrors.push(`Row ${row.line}: "${given}" is not a valid slug. Try "${slugify(given)}".`)
      continue
    }
    const name = (row.cells.title ?? '').toLowerCase().replace(/\s+/g, ' ')
    if (!name) { sheetErrors.push(`Row ${row.line}: fill in the Name.`); continue }
    byName.set(name, [...(byName.get(name) ?? []), row])
  }

  for (const named of byName.values()) {
    const found = existingSlug(named)
    if (found === null) continue
    const slug = found ?? slugify(named[0].cells.title)
    if (!slug) {
      sheetErrors.push(`Rows ${named.map((r) => r.line).join(', ')}: add a "Product slug" column to give "${named[0].cells.title}" an English web address.`)
      continue
    }
    for (const row of named) add(slug, row)
  }
  return groups
}

/** The single value a product-level column has across a product's rows. */
function sharedCell(rows: Row[], column: SheetColumn, errors: string[]) {
  const filled = rows.filter((row) => row.cells[column.key])
  const values = [...new Set(filled.map((row) => row.cells[column.key]))]
  if (values.length > 1) {
    errors.push(`Rows ${filled.map((r) => r.line).join(', ')} have different values for "${column.header}". Use the same value on every row, or fill it on one row only.`)
  }
  return values[0] as string | undefined
}

function findExisting(slug: string, documents: SanityDoc[]) {
  const matches = documents.filter((doc) => !isVersion(doc._id) && doc.slug?.current === slug)
  const ids = [...new Set(matches.map((doc) => baseId(doc._id)))]
  const id = ids[0]
  return {
    duplicate: ids.length > 1,
    id,
    published: matches.find((doc) => doc._id === id),
    draft: matches.find((doc) => doc._id === `drafts.${id}`),
  }
}

/** Resolves names or slugs to references, keeping the existing ones. */
function addReferences(
  existing: Ref[] | undefined, tokens: string[], options: { _id: string; names: string[] }[],
  type: string, label: string, newKey: () => string, errors: string[],
) {
  const refs = clone(existing ?? [])
  let draftOnly = false
  for (const token of tokens) {
    const wanted = normalizeHeader(token)
    const hits = options.filter((option) => option.names.some((name) => normalizeHeader(name) === wanted))
    const id = [...new Set(hits.map((hit) => baseId(hit._id)))]
    if (id.length === 0) { errors.push(`${label} "${token}" does not exist. Create it in the Studio or import it first.`); continue }
    if (id.length > 1) { errors.push(`More than one ${label.toLowerCase()} is called "${token}". Use its slug instead.`); continue }
    const published = hits.some((hit) => hit._id === id[0])
    if (!published) draftOnly = true
    if (refs.some((ref) => ref._ref === id[0])) continue
    refs.push({
      _type: 'reference', _ref: id[0], _key: newKey(),
      ...(published ? {} : { _weak: true, _strengthenOnPublish: { type } }),
    })
  }
  return { refs, draftOnly }
}

/** Adds sheet images, skipping any already on the document. */
function addImages(
  images: ImageValue[] | undefined, urls: string[], alt: string, existing: ExistingData,
  options: PlanOptions, newKey: () => string, warnings: string[],
) {
  const result = clone(images ?? [])
  const pending: string[] = []
  for (const url of urls) {
    const assetId = existing.images.get(url)
    if (!assetId) {
      if (options.imagesResolved) warnings.push(`Could not download ${url}. Check that the link opens the image directly.`)
      else pending.push(url)
      continue
    }
    if (!result.some((image) => image.asset?._ref === assetId)) {
      result.push({ _type: 'image', _key: newKey(), asset: { _type: 'reference', _ref: assetId }, alt })
    }
  }
  return { images: result, pending }
}

function chooseTarget(
  mode: ImportMode, hasDraft: boolean, missing: string[], draftOnlyRefs: boolean, warnings: string[],
): 'draft' | 'published' {
  if (mode === 'draft') return 'draft'
  if (hasDraft) { warnings.push('Has unsaved Studio edits, so the import was added to that draft instead of publishing.'); return 'draft' }
  if (missing.length) { warnings.push('Not complete yet, so it will be saved as a draft.'); return 'draft' }
  if (draftOnlyRefs) { warnings.push('Uses a collection or zone that is not published yet, so it will be saved as a draft.'); return 'draft' }
  return 'published'
}

function finish(
  slug: string, rows: Row[], base: SanityDoc | undefined, doc: SanityDoc, id: string,
  target: 'draft' | 'published', errors: string[], warnings: string[], missing: string[], pendingImages: string[],
): PlannedDocument {
  const document = { ...withoutSystemFields(doc), _id: target === 'draft' ? `drafts.${id}` : id }
  const changed = pendingImages.length > 0 || !base || stable(withoutSystemFields(base)) !== stable(document)
  return {
    slug, title: String(doc.title ?? slug), rows: rows.map((r) => r.line),
    action: !base ? 'create' : changed ? 'update' : 'unchanged',
    target, errors, warnings, missing, pendingImages, document,
  }
}

// --------------------------------------------------------------- collections

function planCollection(slug: string, rows: Row[], existing: ExistingData, options: PlanOptions): PlannedDocument {
  const errors: string[] = []
  const warnings: string[] = []
  const newKey = options.newKey ?? randomKey
  if (rows.length > 1) errors.push(`Rows ${rows.map((r) => r.line).join(', ')} all use the slug "${slug}". Each collection needs one row.`)
  if (slug === 'all') errors.push('The slug "all" is reserved for Shop All.')

  const cells = rows[0].cells
  const found = findExisting(slug, existing.documents)
  if (found.duplicate) errors.push(`More than one collection uses the slug "${slug}". Fix this in the Studio first.`)
  const base = found.draft ?? found.published
  const id = found.id ?? (options.newId ?? (() => crypto.randomUUID()))()
  const doc: SanityDoc = base
    ? clone(base)
    : { _id: id, _type: 'collection', slug: { _type: 'slug', current: slug }, kind: 'category', showInNavigation: true, sortOrder: 100 }

  const cell = (key: string, read: (text: string, header: string) => unknown) => {
    const text = cells[key]
    if (!text) return undefined
    try { return read(text, sheetColumns.collection.find((c) => c.key === key)!.header) }
    catch (error) { errors.push(`Row ${rows[0].line}: ${(error as Error).message}`); return undefined }
  }
  const set = (field: string, value: unknown) => { if (value !== undefined) doc[field] = value }

  set('title', cell('title', (t) => t))
  set('kind', cell('kind', (t, h) => parseChoice(t, h, choices.collectionKind)))
  set('description', cell('description', (t) => t))
  set('showInNavigation', cell('showInNavigation', parseYesNo))
  set('sortOrder', cell('sortOrder', (t, h) => parseNumber(t, h, { integer: true })))

  const seo = { ...(doc.seo as object) } as Record<string, unknown>
  const metaTitle = cell('metaTitle', (t) => t) as string | undefined
  const metaDescription = cell('metaDescription', (t) => t) as string | undefined
  if (metaTitle) seo.metaTitle = metaTitle
  if (metaDescription) seo.metaDescription = metaDescription
  if (metaTitle || metaDescription) doc.seo = seo

  const imageUrl = cell('imageUrl', parseUrl) as string | undefined
  const alt = cells.imageAlt || String(doc.title ?? '')
  let pendingImages: string[] = []
  const image = doc.image as ImageValue | undefined
  if (imageUrl) {
    const { images, pending } = addImages([], [imageUrl], alt, existing, options, newKey, warnings)
    pendingImages = pending
    if (images[0] && images[0].asset?._ref !== image?.asset?._ref) {
      const { _key, ...value } = images[0]
      void _key
      doc.image = value
    }
  }
  if (cells.imageAlt && doc.image) doc.image = { ...(doc.image as ImageValue), alt: cells.imageAlt }

  const missing = (['title', 'kind'] as const).filter((field) => !doc[field]).map((field) => (field === 'title' ? 'Name' : 'Collection type'))
  const target = chooseTarget(options.mode, Boolean(found.draft), missing, false, warnings)
  return finish(slug, rows, base, doc, id, target, errors, warnings, missing, pendingImages)
}

// ------------------------------------------------------------------ products

function planProduct(
  slug: string, rows: Row[], existing: ExistingData, options: PlanOptions, skuOwners: Map<string, { id: string; title: string; slug?: string }>,
): PlannedDocument {
  const errors: string[] = []
  const warnings: string[] = []
  const newKey = options.newKey ?? randomKey
  const found = findExisting(slug, existing.documents)
  if (found.duplicate) errors.push(`More than one product uses the slug "${slug}". Fix this in the Studio first.`)
  const base = found.draft ?? found.published
  const id = found.id ?? (options.newId ?? (() => crypto.randomUUID()))()
  const doc: SanityDoc = base
    ? clone(base)
    : { _id: id, _type: 'product', kind: 'single', slug: { _type: 'slug', current: slug }, intendedUse: 'unconfirmed' }

  const column = (key: string) => productColumnsByKey.get(key)!
  const productCell = <T>(key: string, read: (text: string, header: string) => T): T | undefined => {
    const text = sharedCell(rows, column(key), errors)
    if (!text) return undefined
    try { return read(text, column(key).header) }
    catch (error) { errors.push((error as Error).message); return undefined }
  }
  const text = (t: string) => t
  const set = (target: Record<string, unknown>, field: string, value: unknown) => { if (value !== undefined) target[field] = value }

  set(doc, 'title', productCell('title', text))
  set(doc, 'titleHindi', productCell('titleHindi', text))
  set(doc, 'variety', productCell('variety', text))
  set(doc, 'intendedUse', productCell('intendedUse', (t, h) => parseChoice(t, h, choices.intendedUse)))
  set(doc, 'shortDescription', productCell('shortDescription', (t) => {
    if (t.length > 300) throw new CellError(`Short description is ${t.length} characters; the limit is 300.`)
    return t
  }))
  set(doc, 'extractionMethod', productCell('extractionMethod', (t, h) => parseChoice(t, h, choices.extractionMethod)))
  set(doc, 'ingredients', productCell('ingredients', text))
  set(doc, 'usageInstructions', productCell('usageInstructions', text))
  set(doc, 'storageInstructions', productCell('storageInstructions', text))
  set(doc, 'highlights', productCell('highlights', splitList))
  set(doc, 'certifications', productCell('certifications', splitList))

  const description = productCell('description', text)
  if (description && blocksToText(doc.description as Block[]).join('\n\n') !== paragraphs(description).join('\n\n')) {
    doc.description = textToBlocks(description, newKey)
  }

  const collectionOptions = existing.collections.map((c) => ({ _id: c._id, names: [c.slug ?? '', c.title ?? ''].filter(Boolean) }))
  const collections = addReferences(doc.collections as Ref[], productCell('collections', splitList) ?? [], collectionOptions, 'collection', 'Collection', newKey, errors)
  if (collections.refs.length) doc.collections = collections.refs
  const zoneOptions = existing.zones.map((z) => ({ _id: z._id, names: [z.name ?? ''].filter(Boolean) }))
  const zones = addReferences(doc.deliveryZones as Ref[], productCell('deliveryZones', splitList) ?? [], zoneOptions, 'deliveryZone', 'Delivery zone', newKey, errors)
  if (zones.refs.length) doc.deliveryZones = zones.refs

  const compliance = { ...(doc.compliance as object) } as Record<string, unknown>
  set(compliance, 'manufacturerName', productCell('manufacturerName', text))
  set(compliance, 'manufacturerAddress', productCell('manufacturerAddress', text))
  set(compliance, 'countryOfOrigin', productCell('countryOfOrigin', text))
  set(compliance, 'fssaiLicenseNumber', productCell('fssaiLicenseNumber', (t) => {
    const digits = t.replace(/\s/g, '')
    if (!/^\d{14}$/.test(digits)) throw new CellError(`FSSAI licence number must be 14 digits, not "${t}". In Excel, format the column as Text before typing it.`)
    return digits
  }))
  set(compliance, 'hsnCode', productCell('hsnCode', text))
  set(compliance, 'gstRatePercent', productCell('gstRatePercent', (t, h) => Number(parseChoice(t.replace(/%$/, ''), h, choices.gst))))
  set(compliance, 'shelfLifeMonths', productCell('shelfLifeMonths', (t, h) => parsePositive(t, h, true)))
  set(compliance, 'consumerCare', productCell('consumerCare', text))
  if (Object.keys(compliance).length) doc.compliance = compliance

  const seo = { ...(doc.seo as object) } as Record<string, unknown>
  set(seo, 'metaTitle', productCell('metaTitle', text))
  set(seo, 'metaDescription', productCell('metaDescription', text))
  if (Object.keys(seo).length) doc.seo = seo

  const urls = productCell('imageUrls', (t) => splitList(t).map(parseUrl)) ?? []
  const alt = sharedCell(rows, column('imageAlt'), errors) || String(doc.title ?? slug)
  const { images, pending: pendingImages } = addImages(doc.images as ImageValue[], urls, alt, existing, options, newKey, warnings)
  if (images.length) doc.images = images

  // Sizes: one row each, matched by SKU. Sizes not in the sheet stay as they are.
  const variants = clone((doc.variants as Variant[]) ?? [])
  const rowSkus = new Set<string>()
  for (const row of rows) {
    const cells = row.cells
    const fail = (message: string) => errors.push(`Row ${row.line}: ${message}`)
    const sku = (cells.sku ?? '').toUpperCase()
    if (!sku) { fail('SKU is required.'); continue }
    if (!SKU.test(sku)) { fail(`SKU "${cells.sku}" can only use letters, numbers and hyphens.`); continue }
    const owner = skuOwners.get(sku)
    if (owner && owner.id !== id) { fail(`SKU ${sku} already belongs to "${owner.title}".`); continue }
    if (rowSkus.has(sku)) { fail(`SKU ${sku} is used on more than one row.`); continue }
    rowSkus.add(sku)

    let variant = variants.find((v) => v.sku === sku)
    if (!variant) {
      variant = { _type: 'productVariant', _key: newKey(), sku, packingCharge: 'unconfirmed', isActive: true }
      variants.push(variant)
    }
    const read = <T>(key: string, parse: (text: string, header: string) => T): T | undefined => {
      const value = cells[key]
      if (!value) return undefined
      try { return parse(value, column(key).header) }
      catch (error) { fail((error as Error).message); return undefined }
    }
    set(variant, 'label', read('label', text))
    const netValue = read('netValue', (t, h) => parsePositive(t, h))
    const netUnit = read('netUnit', (t, h) => parseChoice(t, h, choices.unit))
    if (netValue !== undefined || netUnit !== undefined) {
      variant.netQuantity = { ...variant.netQuantity, ...(netValue !== undefined && { value: netValue }), ...(netUnit && { unit: netUnit }) }
    }
    set(variant, 'packType', read('packType', (t, h) => parseChoice(t, h, choices.packType)))
    set(variant, 'mrp', read('mrp', (t, h) => parsePositive(t, h)))
    set(variant, 'price', read('price', (t, h) => parsePositive(t, h)))
    set(variant, 'shippingWeightGrams', read('shippingWeightGrams', (t, h) => parsePositive(t, h, true)))
    set(variant, 'listedWeightGrams', read('listedWeightGrams', (t, h) => parsePositive(t, h, true)))
    set(variant, 'packingCharge', read('packingCharge', (t, h) => parseChoice(t, h, choices.packingCharge)))
    set(variant, 'barcode', read('barcode', (t) => {
      if (/e\+/i.test(t)) throw new CellError(`Barcode "${t}" was rounded by Excel. Format the column as Text and type it again.`)
      return t
    }))
    set(variant, 'isActive', read('isActive', parseYesNo))
    if (variant.price !== undefined && variant.mrp !== undefined && variant.price > variant.mrp) {
      fail(`Selling price ₹${variant.price} is more than MRP ₹${variant.mrp} for ${sku}.`)
    }
  }
  if (variants.length) doc.variants = variants

  const missing = productMissing(doc, existing.defaults)
  if (!images.length && !pendingImages.length) warnings.push('No photo yet, so the store shows the "Photo coming soon" image until one is added.')
  if (doc.intendedUse === 'food' && !compliance.fssaiLicenseNumber && !existing.storeFssai) {
    warnings.push('Food products need an FSSAI licence number. Add the store number in Site settings.')
  }
  const target = chooseTarget(options.mode, Boolean(found.draft), missing, collections.draftOnly || zones.draftOnly, warnings)
  return finish(slug, rows, base, doc, id, target, errors, warnings, missing, pendingImages)
}

const productColumnsByKey = new Map(sheetColumns.product.map((column) => [column.key, column]))

/** Mirrors the product schema's required fields, so "publish" never bypasses them. Photos are optional. */
function productMissing(doc: SanityDoc, defaults: ExistingData['defaults']) {
  const missing: string[] = []
  if (!doc.title) missing.push('Name')
  if (!doc.shortDescription) missing.push('Short description')
  if (!doc.intendedUse || doc.intendedUse === 'unconfirmed') missing.push('Intended use')
  missing.push(...missingDeclarations(doc.compliance as Record<string, unknown> | undefined, defaults)
    .map((title) => `${title} (or set it in Site settings > Product defaults)`))
  const variants = (doc.variants ?? []) as Variant[]
  if (!variants.length) missing.push('At least one size')
  for (const variant of variants) {
    const gaps = [
      !variant.netQuantity?.value && 'Net quantity', !variant.netQuantity?.unit && 'Unit', !variant.packType && 'Pack type',
      variant.mrp === undefined && 'MRP', variant.price === undefined && 'Selling price',
      variant.shippingWeightGrams === undefined && 'Shipping weight (g)',
    ].filter(Boolean)
    if (gaps.length) missing.push(`${variant.sku ?? 'A size'}: ${gaps.join(', ')}`)
  }
  return missing
}

// --------------------------------------------------------------------- entry

export function planImport(kind: SheetKind, table: string[][], existing: ExistingData, options: PlanOptions): ImportPlan {
  const { rows, sheetErrors, ignoredHeaders } = readSheet(kind, table)
  if (sheetErrors.length && rows.length === 0) return { kind, documents: [], sheetErrors, ignoredHeaders }
  const current = existing.documents.filter((doc) => !isVersion(doc._id))
  const label = kind === 'product' ? 'product' : 'collection'

  /** The slug of the one existing item with this Name; null after reporting an ambiguous match. */
  const slugByName = (named: Row[]) => {
    const name = normalizeHeader(named[0].cells.title)
    const matches = current.filter((doc) => doc.slug?.current && normalizeHeader(String(doc.title ?? '')) === name)
    const slugs = [...new Set(matches.map((doc) => doc.slug!.current!))]
    if (slugs.length > 1) {
      sheetErrors.push(`Rows ${named.map((r) => r.line).join(', ')}: more than one ${label} is called "${named[0].cells.title}". Add a "${sheetColumns[kind].find((c) => c.key === 'slug')!.header}" column to choose one.`)
      return null
    }
    return slugs[0]
  }

  if (kind === 'collection') {
    const groups = groupRows(rows, sheetErrors, slugByName)
    const documents = [...groups].map(([slug, group]) => planCollection(slug, group, existing, options))
    return { kind, documents, sheetErrors, ignoredHeaders }
  }

  // Which product owns each SKU today, so a sheet cannot move a sold SKU to another product.
  const skuOwners = new Map<string, { id: string; title: string; slug?: string }>()
  for (const doc of current) {
    for (const variant of (doc.variants as Variant[] | undefined) ?? []) {
      if (variant.sku) skuOwners.set(variant.sku, { id: baseId(doc._id), title: String(doc.title ?? doc.slug?.current), slug: doc.slug?.current })
    }
  }

  // A product row without a slug belongs to the product that already has its SKU, then to the one with its Name.
  const groups = groupRows(rows, sheetErrors, (named) => {
    const owners = [...new Set(named.map((row) => skuOwners.get((row.cells.sku ?? '').toUpperCase())?.slug).filter(Boolean))]
    if (owners.length > 1) {
      sheetErrors.push(`Rows ${named.map((r) => r.line).join(', ')}: these SKUs belong to different products (${owners.join(', ')}). Add a "Product slug" column to choose one.`)
      return null
    }
    return owners[0] ?? slugByName(named)
  })

  const sheetSkus = new Map<string, string>()
  for (const [slug, group] of groups) {
    for (const row of group) {
      const sku = (row.cells.sku ?? '').toUpperCase()
      if (!sku) continue
      const other = sheetSkus.get(sku)
      if (other && other !== slug) sheetErrors.push(`Row ${row.line}: SKU ${sku} is also used by "${other}" in this sheet.`)
      sheetSkus.set(sku, slug)
    }
  }
  const documents = [...groups].map(([slug, group]) => planProduct(slug, group, existing, options, skuOwners))
  return { kind, documents, sheetErrors, ignoredHeaders }
}

/** Every image URL in the plan that has not been uploaded yet. */
export const pendingImageUrls = (plan: ImportPlan) => [...new Set(plan.documents.flatMap((doc) => doc.pendingImages))]

export const planHasErrors = (plan: ImportPlan) =>
  plan.sheetErrors.length > 0 || plan.documents.some((doc) => doc.errors.length > 0)
