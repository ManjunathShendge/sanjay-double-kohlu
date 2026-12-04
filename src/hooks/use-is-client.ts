'use client'

import { useSyncExternalStore } from 'react'

const noopSubscribe = () => () => {}

/** False during the server render and hydration, true once running in the browser. */
export function useIsClient() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}
