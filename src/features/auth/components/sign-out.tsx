'use client'

import { buttonClasses } from '@/components/ui/button'

import { useSignOut } from './use-sign-out'

export function SignOut() {
  const { signOut, pending, error } = useSignOut()
  return <div><button type="button" disabled={pending} aria-busy={pending} onClick={signOut} className={buttonClasses('outline', 'md', 'cursor-pointer')}>{pending ? 'Signing out…' : 'Sign out'}</button>{error && <p role="alert" className="mt-3 text-sm text-crimson">{error}</p>}</div>
}
