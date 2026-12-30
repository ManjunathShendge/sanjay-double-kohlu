import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readAuthConfig } from '../src/lib/auth/config'
import { authMode, loginErrorMessage, passwordStrength, safeReturnTo, validateEmailOnly, validateNewPassword, validateSignIn, validateSignUp } from '../src/features/auth/model'

const configured = { NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' }

test('only explicit customer destinations survive the login redirect', () => {
  for (const value of ['/account', '/cart', '/checkout', '/admin']) assert.equal(safeReturnTo(value), value)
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

test('password strength rewards length and variety', () => {
  assert.equal(passwordStrength('').score, 0)
  assert.equal(passwordStrength('Ab1!').score, 1, 'short passwords are too short whatever they contain')
  assert.equal(passwordStrength('mustardoil').score, 2)
  assert.equal(passwordStrength('Mustardoil').score, 2)
  assert.equal(passwordStrength('Mustardoil7').score, 3)
  assert.equal(passwordStrength('Mustard-oil7').score, 4)
})
test('sign-up validation trims, lowercases and enforces a strong password', () => {
  const ok = validateSignUp({ fullName: '  Ravi   Kumar ', email: ' Ravi@Example.COM ', password: 'Mustardoil7', consent: true })
  assert.deepEqual(ok.errors, {})
  assert.equal(ok.values.fullName, 'Ravi Kumar')
  assert.equal(ok.values.email, 'ravi@example.com')
  assert.ok(validateSignUp({ fullName: '', email: 'a@b.co', password: 'Mustardoil7' }).errors.fullName)
  assert.ok(validateSignUp({ fullName: 'R', email: 'nope', password: 'Mustardoil7' }).errors.email)
  assert.ok(validateSignUp({ fullName: 'R', email: 'a@b.co', password: 'mustardoil' }).errors.password, 'weak passwords are refused')
  assert.ok(validateSignUp({ fullName: 'R', email: 'a@b.co', password: 'Aa1' + 'x'.repeat(80) }).errors.password, 'over-long passwords are refused')
  assert.ok(validateSignUp({ fullName: 42, email: null, password: undefined }).errors.password, 'non-string input is rejected')
})
test('sign-in and reset validation', () => {
  assert.deepEqual(validateSignIn({ email: 'a@b.co', password: 'anything', consent: true }).errors, {})
  assert.ok(validateSignIn({ email: 'a@b.co', password: 'anything', consent: false }).errors.consent, 'consent is required to sign in')
  assert.ok(validateSignUp({ fullName: 'R', email: 'a@b.co', password: 'Mustardoil7', consent: undefined }).errors.consent, 'consent is required to sign up')
  assert.ok(validateSignIn({ email: 'a@b.co', password: '' }).errors.password)
  assert.ok(validateNewPassword({ password: 'Mustardoil7', confirmPassword: 'Mustardoil8' }).errors.confirmPassword)
  assert.deepEqual(validateNewPassword({ password: 'Mustardoil7', confirmPassword: 'Mustardoil7' }).errors, {})
  assert.equal(validateEmailOnly(' X@Y.CO ').email, 'x@y.co')
})
test('tab mode and link errors are fixed values', () => {
  assert.equal(authMode('signup'), 'signup')
  assert.equal(authMode('<script>'), 'signin')
  assert.match(loginErrorMessage('link') ?? '', /expired/)
})
