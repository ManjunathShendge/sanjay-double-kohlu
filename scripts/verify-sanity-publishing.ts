import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { getCliClient } from 'sanity/cli'

// Explicit opt-in: creates a temporary collection, exercises publishing, then removes only its own records.
// Run against a local production server to verify timed cache refresh as well as public API visibility.
async function main() {
  if (!process.argv.includes('--apply')) throw new Error('Pass --apply to run the temporary publishing lifecycle.')
  const baseUrl = process.env.VERIFY_STOREFRONT_URL || 'http://localhost:3100'
  const target = new URL(baseUrl)
  if (!['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)) throw new Error('Use a local storefront for this verification.')
  const client = getCliClient({ apiVersion: '2026-02-27' }).withConfig({ useCdn: false, perspective: 'raw' })
  if (!client.config().token) throw new Error('Sign in with sanity login first.')
  const publicClient = client.withConfig({ token: undefined, perspective: 'published' })
  const slug = `publishing-check-${randomUUID()}`
  const marker = `Publishing check ${slug}`
  const content = {
    _type: 'collection', title: marker, slug: { _type: 'slug', current: slug },
    kind: 'category', description: 'Temporary connection verification. This is not a product collection.',
    showInNavigation: false, sortOrder: 99999,
  }
  const baseline = await client.fetch<string[]>('*[_type in ["product", "collection"]]._id')
  let draftId: string | undefined
  let publishedId: string | undefined

  async function page(path: string) {
    const response = await fetch(`${baseUrl}${path}`, {
      headers: { 'user-agent': 'Twitterbot/1.0' }, signal: AbortSignal.timeout(15000),
    })
    return { status: response.status, body: await response.text() }
  }
  async function eventually(label: string, check: () => Promise<boolean>) {
    console.log(`Checking ${label}...`)
    const deadline = Date.now() + 150000
    while (Date.now() < deadline) {
      if (await check()) { console.log(`PASS: ${label}`); return }
      await new Promise(resolve => setTimeout(resolve, 3000))
    }
    throw new Error(`Timed out: ${label}`)
  }
  const publicRecord = () => publicClient.fetch<{ title: string } | null>(
    '*[_type == "collection" && slug.current == $slug][0]{title}', { slug },
  )
  try {
    assert.equal((await page('/api/health')).status, 200)
    const draft = await client.create({ ...content, _id: 'drafts.' })
    draftId = draft._id
    publishedId = draftId.replace(/^drafts\./, '')
    assert.notEqual(publishedId, draftId)
    assert.equal(await publicRecord(), null)
    assert.equal((await page(`/collections/${slug}`)).status, 404)
    assert.ok(!(await page('/sitemap.xml')).body.includes(slug))
    console.log('PASS: draft excluded from public API, storefront and sitemap')

    await client.transaction().create({ ...content, _id: publishedId }).delete(draftId).commit()
    await eventually('published record visible to unauthenticated API', async () => (await publicRecord())?.title === marker)
    await eventually('new collection route appears without a rebuild', async () => {
      const response = await page(`/collections/${slug}`)
      return response.status === 200 && response.body.includes(marker)
    })
    await eventually('published collection appears in sitemap', async () => (await page('/sitemap.xml')).body.includes(slug))

    const updatedTitle = `${marker} updated`
    await client.patch(publishedId).set({ title: updatedTitle }).commit()
    await eventually('published edit reaches the cached storefront', async () => (await page(`/collections/${slug}`)).body.includes(updatedTitle))

    await client.transaction().create({ ...content, title: updatedTitle, _id: draftId }).delete(publishedId).commit()
    await eventually('unpublished record removed from public API', async () => (await publicRecord()) === null)
    await eventually('unpublished collection route becomes not found', async () => (await page(`/collections/${slug}`)).status === 404)
    await eventually('unpublished collection removed from sitemap', async () => !(await page('/sitemap.xml')).body.includes(slug))
    console.log('PASS: publish/update/unpublish lifecycle through timed cache refresh')
  } finally {
    // Exact IDs returned by this run only; never delete or modify pre-existing content.
    if (draftId && publishedId) await client.transaction().delete(draftId).delete(publishedId).commit()
    const remaining = await client.fetch<string[]>('*[_type in ["product", "collection"]]._id')
    assert.deepEqual([...remaining].sort(), [...baseline].sort(), 'Existing catalog document IDs changed during verification')
    console.log('PASS: temporary records removed; original catalog document IDs preserved')
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1 })
