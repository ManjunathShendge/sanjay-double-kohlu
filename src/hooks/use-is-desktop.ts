'use client'

import { useSyncExternalStore } from 'react'

const QUERY = '(min-width: 1024px)'

/** True at the `lg` breakpoint and above. Renders as desktop on the server. */
export function useIsDesktop() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(QUERY)
      query.addEventListener('change', notify)
      return () => query.removeEventListener('change', notify)
    },
    () => window.matchMedia(QUERY).matches,
    () => true,
  )
}
