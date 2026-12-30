'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { getBrowserAuth } from '@/lib/auth/client'
import { hasFirebaseConfig, signInWithGooglePopup } from '@/lib/auth/firebase'
import { signInWithGoogleTokenAction } from '../actions'
import { safeReturnTo } from '../model'

/**
 * Google sign-in. With Firebase configured, Google's account chooser opens in a popup
 * and its token signs the customer into Supabase. Otherwise Supabase's own Google
 * redirect is used.
 */
export function GoogleSignIn({ enabled, returnTo, consent, onNeedConsent }: {
  enabled: boolean
  returnTo: string
  /** Whether the consent box beside the button is ticked. */
  consent: boolean
  onNeedConsent: () => void
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function signInWithFirebase() {
    const popup = await signInWithGooglePopup()
    if (!popup.ok) {
      setPending(false)
      if (popup.reason === 'blocked') setError('Your browser blocked the Google window. Allow pop-ups for this site and try again.')
      else if (popup.reason === 'failed') setError('Google sign-in was not completed. Please try again.')
      return
    }
    const result = await signInWithGoogleTokenAction({ idToken: popup.idToken, accessToken: popup.accessToken, consent, returnTo })
    if (!result.ok) {
      setError(result.message)
      setPending(false)
      return
    }
    router.replace(result.redirectTo ?? safeReturnTo(returnTo))
    router.refresh()
  }

  async function signInWithRedirect() {
    const callback = new URL('/auth/callback', window.location.origin)
    callback.searchParams.set('returnTo', safeReturnTo(returnTo))
    callback.searchParams.set('consent', 'true')
    const result = await getBrowserAuth().auth.signInWithOAuth({
      provider: 'google', options: { redirectTo: callback.toString(), queryParams: { prompt: 'select_account' } },
    })
    if (result.error) {
      setError('Sign-in is unavailable right now. Please try again shortly.')
      setPending(false)
    }
  }

  async function signIn() {
    if (!enabled || pending) return
    if (!consent) {
      onNeedConsent()
      return
    }
    setPending(true)
    setError('')
    try {
      if (hasFirebaseConfig()) await signInWithFirebase()
      else await signInWithRedirect()
    } catch {
      setError('Could not connect. Please check your connection and try again.')
      setPending(false)
    }
  }

  return <div>
    <button type="button" disabled={!enabled || pending} onClick={signIn}
      aria-busy={pending} aria-describedby={!enabled ? 'sign-in-unavailable' : undefined}
      className="flex min-h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-btn border border-line bg-white px-5 text-base font-medium text-navy transition-colors hover:border-navy disabled:cursor-not-allowed disabled:opacity-60">
      {pending ? <Loader2 aria-hidden className="size-5 animate-spin motion-reduce:animate-none" /> :
        <svg aria-hidden viewBox="0 0 48 48" className="size-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.04 46.98 31.9 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.41 14.41 0 0 1 9.75 24c0-1.59.27-3.13.78-4.59l-7.98-6.19A23.86 23.86 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>}
      {pending ? 'Connecting to Google…' : 'Continue with Google'}
    </button>
    {!enabled && <p id="sign-in-unavailable" role="status" className="mt-4 text-sm leading-relaxed text-muted">Account sign-in is temporarily unavailable. You can still browse the store.</p>}
    {error && <p role="alert" className="mt-4 text-sm leading-relaxed text-crimson">{error}</p>}
  </div>
}
