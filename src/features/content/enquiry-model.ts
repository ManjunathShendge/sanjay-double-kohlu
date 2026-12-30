import { CONSENT_REQUIRED, hasConsent } from '@/lib/consent'

export const ENQUIRY_TOPICS = ['Product question', 'Bulk & wholesale', 'Gifting', 'Order help', 'Other enquiry'] as const

export interface EnquiryInput {
  name: string
  email: string
  phone: string
  topic: (typeof ENQUIRY_TOPICS)[number]
  message: string
}

export type EnquiryErrors = Partial<Record<keyof EnquiryInput | 'consent', string>>

export interface EnquiryState {
  status: 'idle' | 'success' | 'error'
  message: string
  errors?: EnquiryErrors
}

/** Trims and validates a contact form submission. Shared by tests and the server action. */
export function parseEnquiry(values: Record<string, unknown>): { input: EnquiryInput; errors: EnquiryErrors } {
  const text = (key: string) => (typeof values[key] === 'string' ? (values[key] as string).trim() : '')
  const topic = text('topic')
  const input: EnquiryInput = {
    name: text('name'),
    email: text('email').toLowerCase(),
    phone: text('phone'),
    topic: (ENQUIRY_TOPICS as readonly string[]).includes(topic) ? topic as EnquiryInput['topic'] : 'Other enquiry',
    message: text('message'),
  }
  const errors: EnquiryErrors = {}
  if (!input.name) errors.name = 'Enter your name.'
  else if (input.name.length > 100) errors.name = 'Keep your name under 100 characters.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.email) || input.email.length > 254) errors.email = 'Enter a valid email address.'
  if (input.phone) {
    const digits = input.phone.replace(/\D/g, '')
    if (digits.length < 7 || digits.length > 15) errors.phone = 'Enter a valid phone number, or leave it blank.'
  }
  if (input.message.length < 10) errors.message = 'Write at least 10 characters.'
  else if (input.message.length > 3000) errors.message = 'Keep your message under 3,000 characters.'
  if (!hasConsent(values.consent)) errors.consent = CONSENT_REQUIRED
  return { input, errors }
}
