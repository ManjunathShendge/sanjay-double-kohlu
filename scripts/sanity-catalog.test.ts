import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assertUniqueSkus, mapSanityCollection, mapSanityProduct, type SanityCatalogProduct } from '../src/features/catalog/sanity-adapter'
import { resolveCartLines, subtotalMinor } from '../src/features/cart/model'

const document: SanityCatalogProduct = {
  _id: 'oil', title: 'Sesame Oil', slug: 'sesame-oil', intendedUse: 'food', collectionIds: ['seeds'],
  variants: [{ sku: 'OIL-500', netQuantity: { value: 500, unit: 'ml' }, price: 485.25, mrp: 500, isActive: true }],
}

test('content maps to the same product, SKU and price used by the cart', () => {
  const product = mapSanityProduct(document)
  assert.deepEqual(product.collectionIds, ['seeds'])
  assert.equal(product.variants[0].label, '500 ml')
  assert.equal(subtotalMinor(resolveCartLines([product], [{ sku: 'OIL-500', quantity: 2 }])), 97050)
  assert.equal(product.image, undefined)
})
test('only explicitly active, priced and reviewed packs can be bought', () => {
  for (const variant of [
    { ...document.variants![0], isActive: false }, { ...document.variants![0], isActive: null },
    { ...document.variants![0], price: null }, { ...document.variants![0], price: -1 },
    { ...document.variants![0], netQuantity: null },
  ]) assert.equal(mapSanityProduct({ ...document, variants: [variant] }).variants[0].active, false)
  assert.equal(mapSanityProduct({ ...document, intendedUse: 'unconfirmed' }).variants[0].active, false)
})
test('count-based packs and explicit labels do not become litre variants', () => {
  const product = mapSanityProduct({ ...document, variants: [{ sku: 'BOX-3', label: 'Pack of 3', price: 900, isActive: true }] })
  assert.equal(product.variants[0].label, 'Pack of 3')
  assert.equal(product.variants[0].active, true)
})
test('duplicate SKUs fail instead of resolving to an arbitrary product', () => {
  const product = mapSanityProduct(document)
  assert.throws(() => assertUniqueSkus([product, { ...product, id: 'another' }]), /Duplicate catalog SKU/)
})
test('missing images stay empty and navigation visibility is respected', () => {
  const collection = mapSanityCollection({ _id: 'seeds', slug: 'seeds', title: 'Seeds', showInNavigation: false })
  assert.equal(collection.image, undefined)
  assert.equal(collection.showInNavigation, false)
})
test('removed products remain unavailable in a persisted cart', () => {
  const lines = resolveCartLines([], [{ sku: 'REMOVED-1', quantity: 2 }])
  assert.equal(lines[0].available, false)
  assert.equal(subtotalMinor(lines), 0)
})
