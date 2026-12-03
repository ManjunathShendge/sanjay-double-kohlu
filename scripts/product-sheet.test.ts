import assert from 'node:assert/strict'
import { test } from 'node:test'

import { planProductSheetImport, productSheetDrafts } from '../src/sanity/data/product-sheet'

test('sheet prices stay paired with the correct quantity, without invented MRP or shipping weight', () => {
  const drafts = productSheetDrafts()
  assert.deepEqual(drafts.map((product) => [product.slug.current, ...product.variants.map((variant) => variant.price)]), [
    ['white-sesame-oil', 485, 530],
    ['neem-oil', 600, 660],
    ['castor-oil', 600, 660],
    ['flaxseed-oil', 600, 660],
    ['gurbandi-almond-oil', 2250, 2500],
    ['mamra-almond-oil', 4050, 4500],
    ['nigella-oil', 2250, 2500],
    ['walnut-oil', 2700, 3000],
  ])
  const variants = drafts.flatMap((product) => product.variants)
  assert.equal(new Set(variants.map((variant) => variant.sku)).size, 16)
  for (const product of drafts) {
    assert.deepEqual(product.variants.map((variant) => [variant.netQuantity, variant.listedWeightGrams, variant.packingCharge]), [
      [{ value: 1, unit: 'l' }, 900, 'unconfirmed'],
      [{ value: 1, unit: 'kg' }, 1000, 'included'],
    ])
    assert.equal(product.intendedUse, 'unconfirmed')
    for (const variant of product.variants) {
      assert.equal(variant.isActive, false)
      assert.equal('mrp' in variant, false)
      assert.equal('shippingWeightGrams' in variant, false)
    }
  }
})

test('reruns skip existing drafts and published versions of the same product', () => {
  const existing = productSheetDrafts().flatMap((product, index) => [
    { _id: `id-${index}`, slug: product.slug.current, skus: product.variants.map((variant) => variant.sku) },
    { _id: `drafts.id-${index}`, slug: product.slug.current, skus: product.variants.map((variant) => variant.sku) },
  ])
  assert.equal(planProductSheetImport(existing).length, 0)
  assert.equal(planProductSheetImport(existing.slice(0, 2)).length, 7)
})

test('an existing SKU under a different slug blocks the whole import', () => {
  assert.throws(() => planProductSheetImport([
    { _id: 'existing', slug: 'renamed-neem-oil', skus: ['OIL-NEEM-1L'] },
  ]), /SKU conflict/)
})

test('two distinct documents with the same slug require resolution', () => {
  assert.throws(() => planProductSheetImport([
    { _id: 'first', slug: 'neem-oil', skus: [] },
    { _id: 'drafts.second', slug: 'neem-oil', skus: [] },
  ]), /Multiple products/)
})
