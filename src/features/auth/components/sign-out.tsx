'use client'

import { useState } from 'react'
import { getBrowserAuth } from '@/lib/auth/client'
import { buttonClasses } from '@/components/ui/button'

export function SignOut() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function signOut() {
    if (pending) return
    setPending(true)
    setError('')
    try {
      const result = await getBrowserAuth().auth.signOut({ scope: 'local' })
      if (result.error) throw new Error('Sign-out failed')
      // A full navigation discards previously prefetched customer pages as well as client state.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Clear private client state after revoking the session.
      window.location.assign('/login')
    } catch {
      setPending(false)
      setError('Could not sign out. Please try again.')
    }
  }
  return <div><button type="button" disabled={pending} aria-busy={pending} onClick={signOut} className={buttonClasses('outline', 'md', 'cursor-pointer')}>{pending ? 'Signing out…' : 'Sign out'}</button>{error && <p role="alert" className="mt-3 text-sm text-crimson">{error}</p>}</div>
}
