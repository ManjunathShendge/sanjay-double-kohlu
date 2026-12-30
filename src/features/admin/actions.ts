'use server'

import { updateTag } from 'next/cache'
import { after } from 'next/server'

import { sendDelayedEmail, sendDeliveredEmail, sendOutForDeliveryEmail } from '@/features/notifications/server/order-emails'
import { PROMOTIONS_TAG, changePromotionStatus, duplicatePromotion, savePromotion, type SavePromotionResult } from '@/features/promotions/server/promotions'

import { recordActivity } from '@/features/activity/server/record'
import { getPromotion } from '@/features/promotions/server/promotions'

import { getAdminForAction } from './server/auth'
import { cancelCodOrder, changeFulfilment, clearDelay, markDelayed, markSlipsPrinted, resolveReview, saveStaffNote, setExpectedDate, type AdminActionResult } from './server/orders'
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
  const admin = await getAdminForAction('changeFulfilment')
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
  const admin = await getAdminForAction('setExpectedDate')
  if (!admin) return NOT_ALLOWED
  return setExpectedDate({ ...input, actorEmail: admin.email })
}

export async function markDelayedAction(input: { orderNumber: unknown; date: unknown; reason: unknown; notify?: unknown }): Promise<AdminActionResult> {
  const admin = await getAdminForAction('markDelayed')
  if (!admin) return NOT_ALLOWED
  const { date, ...result } = await markDelayed({ ...input, actorEmail: admin.email })
  if (result.ok && date && input.notify === true && typeof input.orderNumber === 'string') {
    const orderNumber = input.orderNumber
    after(() => sendDelayedEmail(orderNumber))
  }
  return result
}

export async function clearDelayAction(input: { orderNumber: unknown }): Promise<AdminActionResult> {
  const admin = await getAdminForAction('clearDelay')
  if (!admin) return NOT_ALLOWED
  return clearDelay({ ...input, actorEmail: admin.email })
}

export async function markSlipsPrintedAction(input: { orderNumbers: unknown }): Promise<AdminActionResult> {
  const admin = await getAdminForAction('markSlipsPrinted')
  if (!admin) return NOT_ALLOWED
  return markSlipsPrinted({ ...input, actorEmail: admin.email })
}

export async function saveStaffNoteAction(input: { orderNumber: unknown; note: unknown }): Promise<AdminActionResult> {
  const admin = await getAdminForAction('saveStaffNote')
  if (!admin) return NOT_ALLOWED
  return saveStaffNote({ ...input, actorEmail: admin.email })
}

export async function cancelCodOrderAction(input: { orderNumber: unknown; reason: unknown }): Promise<AdminActionResult> {
  const admin = await getAdminForAction('cancelCodOrder')
  if (!admin) return NOT_ALLOWED
  return cancelCodOrder({ ...input, actorEmail: admin.email })
}

export async function resolveReviewAction(input: { orderNumber: unknown }): Promise<AdminActionResult> {
  const admin = await getAdminForAction('resolveReview')
  if (!admin) return NOT_ALLOWED
  return resolveReview({ ...input, actorEmail: admin.email })
}

export async function setStockAction(input: { sku: unknown; count: unknown }): Promise<AdminActionResult> {
  const admin = await getAdminForAction('setStock')
  if (!admin) return NOT_ALLOWED
  return setStock({ ...input, actorEmail: admin.email })
}

export async function untrackStockAction(input: { sku: unknown }): Promise<AdminActionResult> {
  const admin = await getAdminForAction('untrackStock')
  if (!admin) return NOT_ALLOWED
  return untrackStock({ ...input, actorEmail: admin.email })
}

/** Shopper carts price offers from a cache; clear it whenever an offer changes. */
function refreshOffers(result: SavePromotionResult) {
  if (result.ok) updateTag(PROMOTIONS_TAG)
  return result
}

/** Offers are written by the promotions feature, so their changes are logged here with who made them. */
async function logOffer(admin: { id: string; email: string }, action: string, summary: (name: string) => string, id: string) {
  const offer = await getPromotion(id).catch(() => null)
  await recordActivity({
    category: 'offer', action, actorType: 'admin', actorId: admin.id, actorEmail: admin.email,
    targetType: 'offer', targetId: id, summary: summary(offer?.name ?? 'an offer'),
    detail: offer ? { name: offer.name, code: offer.code, status: offer.status } : {},
  })
}

export async function savePromotionAction(input: { id?: unknown; promotion: unknown; activate?: boolean }): Promise<SavePromotionResult> {
  const admin = await getAdminForAction('savePromotion')
  if (!admin) return NOT_ALLOWED
  const result = refreshOffers(await savePromotion(input))
  if (result.ok) await logOffer(admin, input.id === undefined ? 'offer.created' : 'offer.updated', (name) => `${input.id === undefined ? 'Created' : 'Edited'} offer "${name}"${input.activate ? ' and made it live' : ''}`, result.id)
  return result
}

export async function changePromotionStatusAction(input: { id: unknown; change: unknown }): Promise<SavePromotionResult> {
  const admin = await getAdminForAction('changePromotionStatus')
  if (!admin) return NOT_ALLOWED
  const result = refreshOffers(await changePromotionStatus(input))
  if (result.ok) await logOffer(admin, 'offer.status_changed', (name) => `Offer "${name}": ${String(input.change)}`, result.id)
  return result
}

export async function duplicatePromotionAction(input: { id: unknown }): Promise<SavePromotionResult> {
  const admin = await getAdminForAction('duplicatePromotion')
  if (!admin) return NOT_ALLOWED
  const result = await duplicatePromotion(input)
  if (result.ok) await logOffer(admin, 'offer.duplicated', (name) => `Duplicated an offer as "${name}"`, result.id)
  return result
}
