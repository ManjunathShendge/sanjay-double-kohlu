import 'server-only'

import { getDatabase, hasDatabaseConfig } from '@/lib/database/postgres'
import { CONSENT_VERSION } from '@/lib/consent'
import { clientHash } from '@/lib/security/client-hash'
import { parseEnquiry, type EnquiryState } from '../enquiry-model'

const HOURLY_LIMIT = 5

/** Saves a contact form message for staff to read in Supabase. */
export async function submitEnquiry(_previous: EnquiryState, formData: FormData): Promise<EnquiryState> {
  // Hidden field that people never fill in; bots usually do. Pretend success.
  if (String(formData.get('company') ?? '')) return { status: 'success', message: 'Thank you. Your message has been sent.' }

  const { input, errors } = parseEnquiry(Object.fromEntries(formData))
  if (Object.keys(errors).length) return { status: 'error', message: 'Please review the highlighted fields.', errors }
  if (!hasDatabaseConfig()) return { status: 'error', message: 'Messages cannot be sent right now. Please try again later.' }

  const sql = getDatabase()
  const hash = await clientHash()
  const [{ recent }] = await sql<{ recent: number }[]>`
    SELECT count(*)::int AS recent FROM contact_enquiries
    WHERE sender_hash = ${hash} AND created_at > now() - interval '1 hour'`
  if (recent >= HOURLY_LIMIT) {
    return { status: 'error', message: 'You have sent several messages recently. Please wait a while before sending another.' }
  }
  await sql`
    INSERT INTO contact_enquiries (name, email, phone, topic, message, sender_hash, consent_version, consent_at)
    VALUES (${input.name}, ${input.email}, ${input.phone || null}, ${input.topic}, ${input.message}, ${hash}, ${CONSENT_VERSION}, now())`
  return { status: 'success', message: 'Thank you. Your message has been sent and we will reply by email.' }
}
