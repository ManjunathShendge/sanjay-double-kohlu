'use server'

import { after } from 'next/server'

import { sendOrderShippedEmail } from '@/features/notifications/server/order-emails'

import { getAdmin } from './server/auth'
import { changeFulfilment, resolveReview, saveStaffNote, type AdminActionResult } from './server/orders'
import { setStock, untrackStock } from './server/stock'

const NOT_ALLOWED: AdminActionResult = { ok: false, message: 'Your session has ended or you do not have access. Sign in again.' }

// Every action re-checks staff access; the page check alone is not enough.

export async function changeFulfilmentAction(input: { orderNumber: unknown; to: unknown; courier?: unknown; trackingNumber?: unknown; trackingUrl?: unknown }): Promise<AdminActionResult> {
  const admin = await getAdmin()
  if (!admin) return NOT_ALLOWED
  const { changed, ...result } = await changeFulfilment({
    orderNumber: input.orderNumber,
    to: input.to,
    shipment: { courier: input.courier, trackingNumber: input.trackingNumber, trackingUrl: input.trackingUrl },
    actorEmail: admin.email,
  })
  // The customer hears about their parcel the first time it is marked shipped.
  if (changed?.to === 'shipped' && typeof input.orderNumber === 'string') {
    const orderNumber = input.orderNumber
    after(() => sendOrderShippedEmail(orderNumber))
  }
  return result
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
