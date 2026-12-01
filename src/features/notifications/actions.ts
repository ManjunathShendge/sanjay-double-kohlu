'use server'

export interface SubscribeState {
  status: 'idle' | 'success' | 'error'
  message: string
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/**
 * Newsletter sign-up.
 *
 * BEFORE LAUNCH: connect an email provider here (store the subscriber and send
 * the 10% welcome code), and add rate limiting. Until then nothing is stored
 * or sent, so do not enable this form on the live site.
 */
export async function subscribeToNewsletter(
  _previous: SubscribeState,
  formData: FormData,
): Promise<SubscribeState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()

  if (!EMAIL.test(email) || email.length > 254) {
    return { status: 'error', message: 'Please enter a valid email address.' }
  }

  // TODO: save `email` with the email provider and trigger the welcome-code email.

  return {
    status: 'success',
    message: 'You’re subscribed. Your 10% welcome code is on its way to your inbox.',
  }
}
