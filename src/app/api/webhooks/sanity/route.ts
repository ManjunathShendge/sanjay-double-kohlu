import { revalidateTag } from 'next/cache'
import type { NextRequest } from 'next/server'
import { parseBody } from 'next-sanity/webhook'

import { recordActivity } from '@/features/activity/server/record'
import { SANITY_CONTENT_TAG } from '@/sanity/lib/live'

/**
 * Called by a Sanity GROQ-powered webhook whenever a document is published,
 * updated or deleted. Clears all cached Sanity content so the storefront never
 * keeps serving an old price or description.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET
  if (!secret) {
    return Response.json({ message: 'Webhook secret is not configured.' }, { status: 500 })
  }

  try {
    // Verifies the signature and waits until the change is readable from the API.
    const { isValidSignature, body } = await parseBody<{ _type?: string; _id?: string; title?: string; name?: string }>(request, secret, true)

    if (!isValidSignature) {
      return Response.json({ message: 'Invalid signature.' }, { status: 401 })
    }
    if (!body?._type) {
      return Response.json({ message: 'Missing document type.' }, { status: 400 })
    }

    // expire: 0 drops the old pages outright. With 'max' the first visitor after a
    // publish was served the previous version (old photos) while it rebuilt.
    revalidateTag(SANITY_CONTENT_TAG, { expire: 0 })
    const label = body.title ?? body.name ?? body._id ?? ''
    await recordActivity({
      category: 'content', action: 'content.changed', actorType: 'admin', targetType: body._type, targetId: body._id ?? null,
      summary: `Studio content changed: ${body._type}${label ? ` "${label}"` : ''}`, source: 'webhook',
    }, request)
    return Response.json({ revalidated: true, type: body._type })
  } catch (error) {
    console.error(error)
    return Response.json({ message: 'Could not process the webhook.' }, { status: 500 })
  }
}
