import 'server-only'

// Transactional email through Resend's REST API (https://resend.com/docs/api-reference/emails/send-email).

export function hasEmailConfig() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)
}

export async function sendEmail(input: {
  to: string[]
  subject: string
  html: string
  text: string
  replyTo?: string | null
  /** Resend drops a repeat send with the same key for 24 hours. */
  idempotencyKey: string
}) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': input.idempotencyKey,
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      ...(input.replyTo ? { reply_to: input.replyTo } : {}),
    }),
    cache: 'no-store',
  })
  if (!response.ok) {
    // Resend's error body names the problem (unverified domain, bad key) without echoing secrets.
    const detail = await response.text().catch(() => '')
    throw new Error(`Resend responded ${response.status}: ${detail.slice(0, 300)}`)
  }
}
