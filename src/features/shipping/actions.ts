'use server'

import type { PincodeCheck } from './pincodes'
import { checkDelivery } from './server/delivery'

/** Checks a pincode for the store, or for one product when its slug is given. */
export async function checkPincodeAction(pincode: unknown, productSlug?: unknown): Promise<PincodeCheck> {
  if (typeof pincode !== 'string' || pincode.length > 12) return { status: 'invalid', message: 'Enter a valid 6-digit pincode.' }
  const slug = typeof productSlug === 'string' && /^[a-z0-9-]{1,120}$/.test(productSlug) ? productSlug : null
  return checkDelivery(pincode, slug)
}
