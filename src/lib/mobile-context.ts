import 'server-only'
import { AsyncLocalStorage } from 'node:async_hooks'

/** Request-local transport adapter. Only the API sets this after verifying auth. */
export interface MobileContext {
  cartKey: string
  orderKey: string | null
  customer: { id: string; name: string; email: string; emailVerified: boolean; createdAt: string; signInMethod: string } | null
}
export const mobileContext = new AsyncLocalStorage<MobileContext>()
