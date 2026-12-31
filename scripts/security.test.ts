import assert from 'node:assert/strict'

import { rateLimitAddress } from '../src/lib/security/ip'

// IPv4 is counted as is; an IPv6 user's whole /64 block counts as one visitor.
assert.equal(rateLimitAddress('203.0.113.7'), '203.0.113.7')
assert.equal(rateLimitAddress('2401:4900:1c2a:5d10:8f3e:1a2b:3c4d:5e6f'), '2401:4900:1c2a:5d10::/64')
assert.equal(rateLimitAddress('2401:4900:1c2a:5d10::1'), '2401:4900:1c2a:5d10::/64', 'another address in the same block')
assert.equal(rateLimitAddress('2401:4900:1C2A:5D10::1'), '2401:4900:1c2a:5d10::/64', 'any case')
assert.equal(rateLimitAddress('2401:4900:1c2a:5d11::1'), '2401:4900:1c2a:5d11::/64', 'the next block is someone else')
assert.equal(rateLimitAddress('2401:db8::1'), '2401:db8:0:0::/64', 'compressed zeros')
assert.equal(rateLimitAddress('2401:4900:0:0::1'), '2401:4900:0:0::/64')
assert.equal(rateLimitAddress('::1'), '0:0:0:0::/64')
assert.equal(rateLimitAddress('[2401:4900:1c2a:5d10::1]'), '2401:4900:1c2a:5d10::/64', 'brackets')
assert.equal(rateLimitAddress('fe80::1%eth0'), 'fe80:0:0:0::/64', 'zone index')
assert.equal(rateLimitAddress('::ffff:203.0.113.7'), '203.0.113.7', 'IPv4 written as IPv6')

console.log('Rate limit address checks passed.')
