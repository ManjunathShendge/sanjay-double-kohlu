// Embedded Sanity Studio. Only store staff (ADMIN_EMAILS) can load it, and editors
// then sign in with their Sanity account, so two locks guard the content.
import { NextStudio } from 'next-sanity/studio'
import { Suspense } from 'react'

import { requireAdmin } from '@/features/admin/server/auth'
import { isSanityConfigured } from '@/sanity/env'

import config from '../../../../sanity.config'

export { metadata, viewport } from 'next-sanity/studio'

export default function StudioPage() {
  if (!isSanityConfigured) {
    return (
      <main className="grid min-h-svh place-items-center p-6 text-center">
        <p className="max-w-md text-ink">
          The content studio is not connected yet. Set <code>NEXT_PUBLIC_SANITY_PROJECT_ID</code> and redeploy.
        </p>
      </main>
    )
  }
  return (
    <Suspense fallback={<main className="grid min-h-svh place-items-center p-6 text-center text-muted">Checking access…</main>}>
      <StaffOnlyStudio />
    </Suspense>
  )
}

async function StaffOnlyStudio() {
  await requireAdmin('Studio', '/studio')
  return <NextStudio config={config} />
}
