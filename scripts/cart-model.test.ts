import assert from 'node:assert/strict'

import type { CatalogProduct } from '../src/features/catalog/model'
import {
  mergeCartLine,
  normalizeQuantity,
  parseStoredCart,
  resolveCartLines,
  subtotalMinor,
} from '../src/features/cart/model'

const products: CatalogProduct[] = [
  {
    id: 'oil',
    slug: 'oil',
    name: 'Test Oil',
    collectionIds: [],
    variants: [
      { sku: 'OIL-500', label: '500 g', price: 499, active: true },
      { sku: 'OIL-1KG', label: '1 kg', price: 899, active: true },
      { sku: 'OIL-PACK', label: 'Pack of 3', price: 1299, active: false },
    ],
  },
]

let merged = mergeCartLine([], 'OIL-500', 1)
merged = mergeCartLine(merged, 'OIL-500', 2)
assert.deepEqual(merged, [{ sku: 'OIL-500', quantity: 3 }])

merged = mergeCartLine(merged, 'OIL-1KG', 1)
assert.equal(merged.length, 2)

assert.equal(normalizeQuantity(-2), 1)
assert.equal(normalizeQuantity(1.5), 1)
assert.equal(normalizeQuantity(500), 99)

const resolved = resolveCartLines(products, [
  { sku: 'OIL-500', quantity: 2 },
  { sku: 'OIL-1KG', quantity: 1 },
  { sku: 'OIL-PACK', quantity: 1 },
  { sku: 'UNKNOWN', quantity: 1 },
])
assert.equal(resolved.length, 4)
assert.equal(resolved[0].lineTotalMinor, 99800)
assert.equal(resolved[1].lineTotalMinor, 89900)
assert.equal(resolved[2].available, false)
assert.equal(resolved[2].reason, 'inactive')
assert.equal(resolved[3].available, false)
assert.equal(resolved[3].reason, 'unknown')
assert.equal(subtotalMinor(resolved), 189700)

assert.deepEqual(parseStoredCart('not-json'), [])
assert.deepEqual(parseStoredCart(JSON.stringify({ version: 0, lines: [] })), [])
assert.deepEqual(parseStoredCart(JSON.stringify({
  version: 1,
  lines: [
    { sku: 'A', quantity: 1 },
    { sku: 'A', quantity: 2 },
    { sku: 'B', quantity: 1.5 },
    { sku: 'C', quantity: 0 },
  ],
})), [{ sku: 'A', quantity: 1 }])

console.log('Cart model checks passed.')
