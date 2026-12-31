'use server'

import { redirect } from 'next/navigation'

import { lookupGuestOrder, type OrderLookupField } from './server/guest-orders'
import { rememberOrder } from './server/orders'

export interface OrderLookupState {
  message: string
  errors?: Partial<Record<OrderLookupField, string>>
  values?: { orderNumber: string; contact: string }
}

/** Opens a guest's order in this browser once its number and checkout email or phone match. */
export async function lookupOrderAction(_previous: OrderLookupState, formData: FormData): Promise<OrderLookupState> {
  const orderNumber = String(formData.get('orderNumber') ?? '').slice(0, 40)
  const contact = String(formData.get('contact') ?? '').slice(0, 254)
  const result = await lookupGuestOrder({ orderNumber, contact, consent: formData.get('consent') })
  if (!result.ok) return { message: result.message, errors: result.errors, values: { orderNumber, contact } }
  await rememberOrder(result.orderId)
  redirect(`/order-confirmation?order=${result.orderNumber}`)
}
