import assert from 'node:assert/strict'

import { parseEnquiry } from '../src/features/content/enquiry-model'

const valid = { name: ' Ravi Kumar ', email: 'Ravi@Example.com ', phone: '', topic: 'Bulk & wholesale', message: 'Do you supply 15 L tins for restaurants?', consent: 'on' }

let result = parseEnquiry(valid)
assert.deepEqual(result.errors, {})
assert.equal(result.input.name, 'Ravi Kumar')
assert.equal(result.input.email, 'ravi@example.com')
assert.equal(result.input.topic, 'Bulk & wholesale')

assert.equal(parseEnquiry({ ...valid, topic: '<script>' }).input.topic, 'Other enquiry', 'unknown topics are replaced')
assert.ok(parseEnquiry({ ...valid, name: '' }).errors.name)
assert.ok(parseEnquiry({ ...valid, email: 'nope' }).errors.email)
assert.ok(parseEnquiry({ ...valid, phone: '12' }).errors.phone)
assert.deepEqual(parseEnquiry({ ...valid, phone: '+91 98765 43210' }).errors, {})
assert.ok(parseEnquiry({ ...valid, message: 'short' }).errors.message)
assert.ok(parseEnquiry({ ...valid, message: 'x'.repeat(3001) }).errors.message)
assert.ok(parseEnquiry({ ...valid, consent: undefined }).errors.consent, 'consent is required')

result = parseEnquiry({ name: 42, email: null })
assert.ok(result.errors.name && result.errors.email && result.errors.message, 'non-string values are rejected')

console.log('Enquiry model checks passed: trimming, topics, and field validation.')
