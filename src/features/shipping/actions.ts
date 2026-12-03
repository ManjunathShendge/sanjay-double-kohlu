'use server'

import type { PincodeCheck } from './pincodes'
import { checkDelivery } from './server/delivery'

export async function checkPincodeAction(pincode: unknown): Promise<PincodeCheck> {
  if (typeof pincode !== 'string' || pincode.length > 12) return { status: 'invalid', message: 'Enter a valid 6-digit pincode.' }
  return checkDelivery(pincode)
}
