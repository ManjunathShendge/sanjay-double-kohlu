import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServerClient } from '@supabase/ssr'

function fixture(initial = []) {
  const jar = new Map(initial.map(cookie => [cookie.name, cookie]))
  const calls = []
  const client = createServerClient('https://test.supabase.co', 'sb_publishable_test', {
    global: { fetch: async (url, options) => {
      calls.push({ url: String(url), options })
      return Response.json({ code: 'bad_jwt', message: 'Invalid token' }, { status: 401 })
    } },
    cookies: {
      getAll: () => [...jar.values()],
      setAll: values => values.forEach(cookie => jar.set(cookie.name, cookie)),
    },
  })
  return { client, jar, calls }
}

test('anonymous requests have no authenticated user', async () => {
  const { client, calls } = fixture()
  const { data } = await client.auth.getUser()
  assert.equal(data.user, null)
  assert.equal(calls.length, 0)
})

test('Google OAuth uses PKCE and stores its verifier in a cookie', async () => {
  const { client, jar } = fixture()
  const { data, error } = await client.auth.signInWithOAuth({ provider: 'google', options: {
    redirectTo: 'http://localhost:3000/auth/callback?returnTo=%2Faccount', skipBrowserRedirect: true,
  } })
  assert.equal(error, null)
  const url = new URL(data.url)
  assert.equal(url.hostname, 'test.supabase.co')
  assert.equal(url.searchParams.get('provider'), 'google')
  assert.equal(url.searchParams.get('code_challenge_method'), 's256')
  assert.ok(url.searchParams.get('code_challenge'))
  assert.ok([...jar.keys()].some(name => name.includes('code-verifier')))
})

test('a forged cookie user is rejected by the Auth server', async () => {
  const session = { access_token: 'forged-token', refresh_token: 'forged-refresh',
    expires_at: Math.floor(Date.now() / 1000) + 3600, expires_in: 3600, token_type: 'bearer',
    user: { id: 'attacker-controlled-user', email: 'forged@example.com' } }
  const { client, calls } = fixture([{ name: 'sb-test-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(session)).toString('base64url') }])
  const { data, error } = await client.auth.getUser()
  assert.equal(data.user, null)
  assert.ok(error)
  assert.ok(calls.some(call => call.url.endsWith('/auth/v1/user')))
})

test('an invalid OAuth code never creates an authenticated session', async () => {
  const { client } = fixture()
  const { data, error } = await client.auth.exchangeCodeForSession('invalid-code')
  assert.ok(error)
  assert.equal(data.session, null)
})
