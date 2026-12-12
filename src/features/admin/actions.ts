'use server'

import { updateTag } from 'next/cache'
import { after } from 'next/server'

import { sendDelayedEmail, sendDeliveredEmail, sendOutForDeliveryEmail } from '@/features/notifications/server/order-emails'
import { PROMOTIONS_TAG, changePromotionStatus, duplicatePromotion, savePromotion, type SavePromotionResult } from '@/features/promotions/server/promotions'

import { getAdmin } from './server/auth'
import { changeFulfilment, clearDelay, markDelayed, markSlipsPrinted, resolveReview, saveStaffNote, setExpectedDate, type AdminActionResult } from './server/orders'
import { setStock, untrackStock } from './server/stock'

const NOT_ALLOWED = { ok: false as const, message: 'Your session has ended or you do not have access. Sign in again.' }

// Every action re-checks staff access; the page check alone is not enough.

export async function changeFulfilmentAction(input: {
  orderNumber: unknown
  to: unknown
  deliveryPerson?: unknown
  deliveryPersonPhone?: unknown
  receivedBy?: unknown
}): Promise<AdminActionResult> {
  const admin = await getAdmin()
  if (!admin) return NOT_ALLOWED
  const { changed, ...result } = await changeFulfilment({
    orderNumber: input.orderNumber,
    to: input.to,
    dispatch: { deliveryPerson: input.deliveryPerson, deliveryPersonPhone: input.deliveryPersonPhone, receivedBy: input.receivedBy },
    actorEmail: admin.email,
  })
  // The customer hears the first time their order goes out, and when it is delivered.
  if (changed?.forward && typeof input.orderNumber === 'string') {
    const orderNumber = input.orderNumber
    if (changed.to === 'out_for_delivery') after(() => sendOutForDeliveryEmail(orderNumber))
    if (changed.to === 'delivered') after(() => sendDeliveredEmail(orderNumber))
  }
  return result
}

export async function setExpectedDateAction(input: { orderNumber: unknown; date: unknown }): Promise<AdminActionResult> {
  const admin = await getAdmin()
  if (!admin) return NOT_ALLOWED
  return setExpectedDate({ ...input, actorEmail: admin.email })
}

export async function markDelayedAction(input: { orderNumber: unknown; date: unknown; reason: unknown; notify?: unknown }): Promise<AdminActionResult> {
  const admin = await getAdmin()
  if (!admin) return NOT_ALLOWED
  const { date, ...result } = await markDelayed({ ...input, actorEmail: admin.email })
  if (result.ok && date && input.notify === true && typeof input.orderNumber === 'string') {
    const orderNumber = input.orderNumber
    after(() => sendDelayedEmail(orderNumber))
  }
  return result
}

export async function clearDelayAction(input: { orderNumber: unknown }): Promise<AdminActionResult> {
  const admin = await getAdmin()
  if (!admin) return NOT_ALLOWED
  return clearDelay({ ...input, actorEmail: admin.email })
}

export async function markSlipsPrintedAction(input: { orderNumbers: unknown }): Promise<AdminActionResult> {
  const admin = await getAdmin()
  if (!admin) return NOT_ALLOWED
  return markSlipsPrinted({ ...input, actorEmail: admin.email })
}

export async function saveStaffNoteAction(input: { orderNumber: unknown; note: unknown }): Promise<AdminActionResult> {
  const admin = await getAdmin()
  if (!admin) return NOT_ALLOWED
  return saveStaffNote({ ...input, actorEmail: admin.email })
}

export async function resolveReviewAction(input: { orderNumber: unknown }): Promise<AdminActionResult> {
  const admin = await getAdmin()
  if (!admin) return NOT_ALLOWED
  return resolveReview({ ...input, actorEmail: admin.email })
}

export async function setStockAction(input: { sku: unknown; count: unknown }): Promise<AdminActionResult> {
  const admin = await getAdmin()
  if (!admin) return NOT_ALLOWED
  return setStock({ ...input, actorEmail: admin.email })
}

export async function untrackStockAction(input: { sku: unknown }): Promise<AdminActionResult> {
  const admin = await getAdmin()
  if (!admin) return NOT_ALLOWED
  return untrackStock({ ...input, actorEmail: admin.email })
}

/** Shopper carts price offers from a cache; clear it whenever an offer changes. */
function refreshOffers(result: SavePromotionResult) {
  if (result.ok) updateTag(PROMOTIONS_TAG)
  return result
}

export async function savePromotionAction(input: { id?: unknown; promotion: unknown; activate?: boolean }): Promise<SavePromotionResult> {
  if (!await getAdmin()) return NOT_ALLOWED
  return refreshOffers(await savePromotion(input))
}

export async function changePromotionStatusAction(input: { id: unknown; change: unknown }): Promise<SavePromotionResult> {
  if (!await getAdmin()) return NOT_ALLOWED
  return refreshOffers(await changePromotionStatus(input))
}

export async function duplicatePromotionAction(input: { id: unknown }): Promise<SavePromotionResult> {
  if (!await getAdmin()) return NOT_ALLOWED
  return duplicatePromotion(input)
}
