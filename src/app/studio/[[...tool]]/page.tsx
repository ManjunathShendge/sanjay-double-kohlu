// Embedded Sanity Studio. Editors sign in with their Sanity account.
import { NextStudio } from 'next-sanity/studio'

import { isSanityConfigured } from '@/sanity/env'

import config from '../../../../sanity.config'

export { metadata, viewport } from 'next-sanity/studio'

export default function StudioPage() {
  if (!isSanityConfigured) {
    return (
      <main className="grid min-h-svh place-items-center p-6 text-center">
        <p className="max-w-md text-charcoal">
          The content studio is not connected yet. Set <code>NEXT_PUBLIC_SANITY_PROJECT_ID</code> and redeploy.
        </p>
      </main>
    )
  }
  return <NextStudio config={config} />
}
