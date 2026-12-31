import 'server-only'

import crypto from 'node:crypto'
import { headers } from 'next/headers'

import { clientIp } from '@/features/activity/model'
import { rateLimitAddress } from './ip'

/**
 * A salted hash of the visitor's IP address (an IPv6 user's whole /64 block), for rate
 * limits that must not store the address itself. Netlify's own client header comes
 * first: it cannot be set by the visitor, unlike the start of X-Forwarded-For.
 */
export async function clientHash() {
  const list = await headers()
  const ip = clientIp([list.get('x-nf-client-connection-ip'), list.get('x-forwarded-for'), list.get('x-real-ip')])
  return crypto.createHash('sha256').update(`${process.env.DATABASE_URL ?? ''}:${ip ? rateLimitAddress(ip) : 'unknown'}`).digest('hex')
}
