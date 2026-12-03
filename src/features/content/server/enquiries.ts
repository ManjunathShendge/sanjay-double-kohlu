import 'server-only'

import crypto from 'node:crypto'
import { headers } from 'next/headers'

import { getDatabase, hasDatabaseConfig } from '@/lib/database/postgres'
import { parseEnquiry, type EnquiryState } from '../enquiry-model'

const HOURLY_LIMIT = 5

async function senderHash() {
  const list = await headers()
  const ip = list.get('x-forwarded-for')?.split(',')[0]?.trim() || list.get('x-real-ip') || 'unknown'
  // Salted so stored values cannot be reversed into IP addresses.
  return crypto.createHash('sha256').update(`${process.env.DATABASE_URL ?? ''}:${ip}`).digest('hex')
}

/** Saves a contact form message for staff to read in Supabase. */
export async function submitEnquiry(_previous: EnquiryState, formData: FormData): Promise<EnquiryState> {
  // Hidden field that people never fill in; bots usually do. Pretend success.
  if (String(formData.get('company') ?? '')) return { status: 'success', message: 'Thank you. Your message has been sent.' }

  const { input, errors } = parseEnquiry(Object.fromEntries(formData))
  if (Object.keys(errors).length) return { status: 'error', message: 'Please review the highlighted fields.', errors }
  if (!hasDatabaseConfig()) return { status: 'error', message: 'Messages cannot be sent right now. Please try again later.' }

  const sql = getDatabase()
  const hash = await senderHash()
  const [{ recent }] = await sql<{ recent: number }[]>`
    SELECT count(*)::int AS recent FROM contact_enquiries
    WHERE sender_hash = ${hash} AND created_at > now() - interval '1 hour'`
  if (recent >= HOURLY_LIMIT) {
    return { status: 'error', message: 'You have sent several messages recently. Please wait a while before sending another.' }
  }
  await sql`
    INSERT INTO contact_enquiries (name, email, phone, topic, message, sender_hash)
    VALUES (${input.name}, ${input.email}, ${input.phone || null}, ${input.topic}, ${input.message}, ${hash})`
  return { status: 'success', message: 'Thank you. Your message has been sent and we will reply by email.' }
}
