'use server'

import { confirmPayment, startCheckout } from './server/mutations'

export async function startCheckoutAction(customer: unknown, lines: unknown, offers?: { couponCode?: unknown; expectedTotalMinor?: unknown; paymentMethod?: unknown; consent?: unknown }) {
  return startCheckout(customer, lines, offers)
}

export async function confirmPaymentAction(response: unknown) {
  return confirmPayment(response)
}
