import assert from 'node:assert/strict'

import { checkPincode, DELIVER_EVERYWHERE, describeEstimate, normalizePincode, parsePincodeList, type DeliveryRules } from '../src/features/shipping/pincodes'

// Reading pasted lists
assert.deepEqual(parsePincodeList('411001, 411002\n411005 - 411010;110001').ranges, [
  [411001, 411001], [411002, 411002], [411005, 411010], [110001, 110001],
])
assert.deepEqual(parsePincodeList('411001–411003').ranges, [[411001, 411003]], 'en dash ranges are accepted')
assert.deepEqual(parsePincodeList('').ranges, [])
assert.deepEqual(parsePincodeList(undefined).ranges, [])
assert.deepEqual(parsePincodeList('41100, 011001, 411010-411001, abc, 411001-411002-411003').invalid,
  ['41100', '011001', '411010-411001', 'abc', '411001-411002-411003'])

assert.equal(normalizePincode(' 411 001 '), '411001')
assert.equal(normalizePincode('41100'), null)
assert.equal(normalizePincode('011001'), null, 'Indian pincodes never start with 0')

const listed: DeliveryRules = {
  coverage: 'listed',
  zones: [
    { id: 'zone-pune', name: 'Pune city', ranges: parsePincodeList('411001-411062').ranges, days: 2, estimate: '1–2 days' },
    { id: 'zone-mumbai', name: 'Mumbai', ranges: parsePincodeList('400001, 400002').ranges, days: null, estimate: null },
    { id: 'zone-thane', name: 'Thane', ranges: parsePincodeList('400601').ranges, days: 0, estimate: null },
  ],
  blocked: parsePincodeList('411050').ranges,
  defaultDays: 5,
  defaultEstimate: '4–7 days',
  unavailableMessage: null,
}

assert.deepEqual(checkPincode(listed, '411030'), { status: 'available', pincode: '411030', zone: 'Pune city', days: 2, estimate: '1–2 days' })
assert.deepEqual(checkPincode(listed, '400002'), { status: 'available', pincode: '400002', zone: 'Mumbai', days: 5, estimate: '4–7 days' }, 'zones without days use the defaults')
assert.deepEqual(checkPincode(listed, '400601'), { status: 'available', pincode: '400601', zone: 'Thane', days: 0, estimate: 'Same day' }, 'days alone produce the wording')
assert.equal(checkPincode(listed, '411050').status, 'unavailable', 'blocked pincodes win over zones')
assert.equal(checkPincode(listed, '560001').status, 'unavailable', 'listed coverage refuses pincodes outside every zone')
assert.equal(checkPincode(listed, '12345').status, 'invalid')
assert.equal(checkPincode({ ...listed, unavailableMessage: 'Coming soon to your area.' }, '560001').status === 'unavailable'
  && (checkPincode({ ...listed, unavailableMessage: 'Coming soon to your area.' }, '560001') as { message: string }).message, 'Coming soon to your area.')

const everywhere: DeliveryRules = { ...listed, coverage: 'everywhere' }
assert.deepEqual(checkPincode(everywhere, '560001'), { status: 'available', pincode: '560001', zone: null, days: 5, estimate: '4–7 days' })
assert.equal(checkPincode(everywhere, '411050').status, 'unavailable', 'blocked pincodes still apply when delivering everywhere')

assert.equal(checkPincode(DELIVER_EVERYWHERE, '781001').status, 'available', 'no delivery areas set up means every pincode is served')

// Products limited to some zones
const tinsOnlyInPune = ['zone-pune']
assert.equal(checkPincode(listed, '411030', tinsOnlyInPune).status, 'available')
const notForProduct = checkPincode(listed, '400002', tinsOnlyInPune)
assert.ok(notForProduct.status === 'unavailable' && notForProduct.reason === 'product', 'the store delivers there, but not this product')
const nowhere = checkPincode(listed, '560001', tinsOnlyInPune)
assert.ok(nowhere.status === 'unavailable' && nowhere.reason === 'area', 'outside every zone is an area problem, not a product one')
assert.equal(checkPincode(listed, '411050', tinsOnlyInPune).status, 'unavailable', 'blocked pincodes win for products too')
assert.equal(checkPincode(listed, '400002', []).status, 'available', 'a product with no zones goes wherever the store delivers')
assert.equal(checkPincode(everywhere, '560001', tinsOnlyInPune).status, 'unavailable', 'zone limits apply even when the store delivers everywhere')

assert.equal(describeEstimate(1, null), '1 day')
assert.equal(describeEstimate(null, null), null)

console.log('Delivery model checks passed: list parsing, zones, blocked pincodes, coverage modes and product zones.')
