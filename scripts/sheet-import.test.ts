import assert from 'node:assert/strict'
import { test } from 'node:test'

import { parseCsv, toCsv } from '../src/sanity/import/csv'
import { planHasErrors, planImport, type ExistingData, type SanityDoc } from '../src/sanity/import/plan'
import { productColumns } from '../src/sanity/import/sheet-format'

let counter = 0
const options = { mode: 'draft' as const, newId: () => `new-${++counter}`, newKey: () => `k${++counter}` }
const headers = (keys: string[]) => keys.map((key) => productColumns.find((c) => c.key === key)!.header)

function existing(documents: SanityDoc[] = []): ExistingData {
  return {
    documents,
    collections: [{ _id: 'col-cold', title: 'Cold Pressed Oils', slug: 'cold-pressed-oils' }, { _id: 'drafts.col-new', title: 'New', slug: 'new' }],
    zones: [{ _id: 'zone-east', name: 'East Delhi' }],
    images: new Map([['https://img.test/a.jpg', 'image-a']]),
  }
}

const sesame: SanityDoc = {
  _id: 'p1', _type: 'product', kind: 'single', title: 'White Sesame Oil', slug: { _type: 'slug', current: 'white-sesame-oil' },
  intendedUse: 'food', shortDescription: 'Pressed slowly.', highlights: ['Wood pressed'],
  images: [{ _type: 'image', _key: 'i1', asset: { _type: 'reference', _ref: 'image-old' }, alt: 'Front' }],
  collections: [{ _type: 'reference', _ref: 'col-old', _key: 'c1' }],
  compliance: { manufacturerName: 'SKW', manufacturerAddress: 'Delhi', countryOfOrigin: 'India', hsnCode: '1515', gstRatePercent: 5, consumerCare: 'care' },
  variants: [
    { _type: 'productVariant', _key: 'v1', sku: 'OIL-WSES-1L', netQuantity: { value: 1, unit: 'l' }, packType: 'bottle', mrp: 550, price: 485, shippingWeightGrams: 1050, isActive: true },
    { _type: 'productVariant', _key: 'v2', sku: 'OIL-WSES-1KG', netQuantity: { value: 1, unit: 'kg' }, packType: 'tin', mrp: 600, price: 530, shippingWeightGrams: 1100, isActive: true },
  ],
}

test('CSV reader handles quotes, line breaks, BOM, semicolons and trailing blank rows', () => {
  assert.deepEqual(parseCsv('﻿a,b\r\n"x, y","line 1\nline 2"\r\n,\r\n'), [['a', 'b'], ['x, y', 'line 1\nline 2']])
  assert.deepEqual(parseCsv('a;b\n1;"2;3"'), [['a', 'b'], ['1', '2;3']])
  assert.deepEqual(parseCsv(toCsv([['He said "hi"', 'a,b']])), [['He said "hi"', 'a,b']])
})

test('blank cells keep existing values and sizes missing from the sheet are kept', () => {
  const table = [headers(['slug', 'sku', 'price', 'highlights', 'shortDescription']), ['white-sesame-oil', 'oil-wses-1l', '₹499', '', '']]
  const plan = planImport('product', table, existing([sesame]), options)
  assert.equal(planHasErrors(plan), false)
  const [doc] = plan.documents
  assert.equal(doc.action, 'update')
  assert.equal(doc.document._id, 'drafts.p1')
  const variants = doc.document.variants as { sku: string; price: number; mrp: number }[]
  assert.deepEqual(variants.map((v) => [v.sku, v.price, v.mrp]), [['OIL-WSES-1L', 499, 550], ['OIL-WSES-1KG', 530, 600]])
  assert.deepEqual(doc.document.highlights, ['Wood pressed'])
  assert.equal(doc.document.shortDescription, 'Pressed slowly.')
  assert.deepEqual(doc.document.compliance, sesame.compliance)
})

test('collections and images are added to, never replaced; re-importing is a no-op', () => {
  const table = [headers(['slug', 'sku', 'collections', 'imageUrls']), ['white-sesame-oil', 'OIL-WSES-1L', 'Cold Pressed Oils', 'https://img.test/a.jpg']]
  const doc = planImport('product', table, existing([sesame]), options).documents[0]
  assert.deepEqual((doc.document.collections as { _ref: string }[]).map((c) => c._ref), ['col-old', 'col-cold'])
  assert.deepEqual((doc.document.images as { asset: { _ref: string } }[]).map((i) => i.asset._ref), ['image-old', 'image-a'])

  const again = planImport('product', table, existing([{ ...doc.document, _id: 'p1' }]), options).documents[0]
  assert.equal(again.action, 'unchanged')
})

test('a new product is a draft until complete, and publish mode never overwrites a pending draft', () => {
  const table = [headers(['title', 'sku', 'price']), ['Neem Oil', 'OIL-NEEM-1L', '600']]
  const created = planImport('product', table, existing(), { ...options, mode: 'publish' }).documents[0]
  assert.equal(created.slug, 'neem-oil')
  assert.equal(created.action, 'create')
  assert.equal(created.target, 'draft')
  assert.ok(!created.missing.includes('Image URLs'))
  assert.ok(created.warnings.some((w) => w.startsWith('No photo yet')))
  assert.ok(created.missing.includes('OIL-NEEM-1L: Net quantity, Unit, Pack type, MRP, Shipping weight (g)'))

  const update = [headers(['slug', 'sku', 'price']), ['white-sesame-oil', 'OIL-WSES-1L', '490']]
  assert.equal(planImport('product', update, existing([sesame]), { ...options, mode: 'publish' }).documents[0].target, 'published')
  const withDraft = existing([sesame, { ...sesame, _id: 'drafts.p1', title: 'Edited in Studio' }])
  const planned = planImport('product', update, withDraft, { ...options, mode: 'publish' }).documents[0]
  assert.equal(planned.target, 'draft')
  assert.equal(planned.document.title, 'Edited in Studio')
})

test('bad values block the import instead of writing partial data', () => {
  const table = [
    headers(['slug', 'sku', 'mrp', 'price', 'netUnit', 'fssaiLicenseNumber', 'collections']),
    ['white-sesame-oil', 'OIL-WSES-1L', '400', '485', 'litre', '1.23457E+13', 'Missing Collection'],
    ['neem-oil', 'OIL-WSES-1KG', '', '', '', '', ''],
  ]
  const plan = planImport('product', table, existing([sesame]), options)
  assert.equal(planHasErrors(plan), true)
  const errors = plan.documents.flatMap((doc) => doc.errors).join('\n')
  assert.match(errors, /more than MRP/)
  assert.match(errors, /FSSAI licence number must be 14 digits/)
  assert.match(errors, /"Missing Collection" does not exist/)
  assert.match(errors, /SKU OIL-WSES-1KG already belongs to "White Sesame Oil"/)
  assert.doesNotMatch(errors, /Unit/)
})

test('product-level cells must agree across a product\'s size rows', () => {
  const table = [headers(['slug', 'sku', 'title']), ['castor-oil', 'C-1L', 'Castor Oil'], ['castor-oil', 'C-1KG', 'Castor oil']]
  assert.match(planImport('product', table, existing(), options).documents[0].errors.join(), /different values for "Name"/)
})

test('collection sheet creates with defaults and rejects the reserved slug', () => {
  const plan = planImport('collection', [['Name', 'Collection type'], ['Gifting', 'campaign'], ['All', '']], existing(), options)
  const [gifting, all] = plan.documents
  assert.deepEqual([gifting.document.slug, gifting.document.kind, gifting.document.showInNavigation, gifting.document.sortOrder],
    [{ _type: 'slug', current: 'gifting' }, 'campaign', true, 100])
  assert.match(all.errors.join(), /reserved/)
})

test('store defaults cover the shared legal declarations, so new products only need their own details', () => {
  const table = [
    headers(['title', 'sku', 'netValue', 'netUnit', 'packType', 'mrp', 'price', 'shippingWeightGrams', 'intendedUse', 'shortDescription', 'imageUrls']),
    ['Neem Oil', 'OIL-NEEM-1L', '1', 'l', 'bottle', '650', '600', '1050', 'external', 'Cold-pressed neem oil.', 'https://img.test/a.jpg'],
  ]
  const withoutDefaults = planImport('product', table, existing(), { ...options, mode: 'publish' }).documents[0]
  assert.ok(withoutDefaults.missing.some((m) => m.startsWith('Manufacturer name')))
  assert.ok(!withoutDefaults.missing.some((m) => m.startsWith('HSN code')), 'HSN code is optional')
  assert.equal(withoutDefaults.target, 'draft')

  const data = existing()
  data.defaults = { manufacturerName: 'SKW', manufacturerAddress: 'Delhi', countryOfOrigin: 'India', gstRatePercent: 5, consumerCare: 'care' }
  const planned = planImport('product', table, data, { ...options, mode: 'publish' }).documents[0]
  assert.deepEqual(planned.missing, [])
  assert.equal(planned.target, 'published')
  assert.equal(planned.document.compliance, undefined, 'defaults are read at display time, not copied into each product')
})

test('rows without a slug find the existing product by SKU, then by Name', () => {
  const renamed = { ...sesame, slug: { _type: 'slug' as const, current: 'sesame-oil-white' } }
  const bySku = [headers(['title', 'sku', 'price']), ['Til Oil', 'OIL-WSES-1L', '499'], ['Til Oil', 'OIL-WSES-500ML', '260']]
  const plan = planImport('product', bySku, existing([renamed]), options)
  assert.equal(planHasErrors(plan), false)
  assert.deepEqual(plan.documents.map((d) => [d.slug, d.action]), [['sesame-oil-white', 'update']])
  assert.equal((plan.documents[0].document.variants as unknown[]).length, 3)

  const byName = [headers(['title', 'sku']), ['white sesame oil', 'OIL-WSES-250ML']]
  assert.equal(planImport('product', byName, existing([renamed]), options).documents[0].slug, 'sesame-oil-white')
})
