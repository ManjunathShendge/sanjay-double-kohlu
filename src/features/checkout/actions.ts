'use server'

import { createCheckoutDraft } from './server/mutations'

export async function createCheckoutDraftAction(lines: Array<{ sku: string; quantity: number }>) {
  return createCheckoutDraft(lines)
}
