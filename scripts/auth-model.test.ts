import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readAuthConfig } from '../src/lib/auth/config'
import { loginErrorMessage, safeReturnTo } from '../src/features/auth/model'

const configured = { NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' }

test('only explicit customer destinations survive the login redirect', () => {
  for (const value of ['/account', '/cart', '/checkout']) assert.equal(safeReturnTo(value), value)
  for (const value of ['https://evil.example', '//evil.example', '/\\evil.example', '/%2fevil.example', '/checkout?next=https://evil.example', ['//evil.example'], null, 'javascript:alert(1)']) {
    assert.equal(safeReturnTo(value), '/account')
  }
})
test('configuration fails closed for missing settings and secret keys', () => {
  assert.equal(readAuthConfig(configured).ready, true)
  for (const key of Object.keys(configured)) assert.equal(readAuthConfig({ ...configured, [key]: '' }).ready, false)
  assert.equal(readAuthConfig({ ...configured, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_not-for-browser' }).ready, false)
})
test('Supabase origins require HTTPS and reject paths or embedded credentials', () => {
  for (const url of ['https://example.supabase.co', 'https://auth.store.example']) {
    assert.equal(readAuthConfig({ ...configured, NEXT_PUBLIC_SUPABASE_URL: url }).ready, true)
  }
  for (const url of ['http://store.example', 'javascript:alert(1)', 'https://user:pass@store.example', 'https://store.example/callback', 'https://store.example?other=1']) {
    assert.equal(readAuthConfig({ ...configured, NEXT_PUBLIC_SUPABASE_URL: url }).ready, false)
  }
})
test('provider error strings never become reflected page content', () => {
  assert.equal(loginErrorMessage(undefined), undefined)
  assert.equal(loginErrorMessage('<script>alert(1)</script>'), 'Google sign-in was not completed. Please try again.')
})
