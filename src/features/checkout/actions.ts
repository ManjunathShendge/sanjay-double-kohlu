'use server'

import { confirmPayment, startCheckout } from './server/mutations'

export async function startCheckoutAction(customer: unknown, lines: unknown) {
  return startCheckout(customer, lines)
}

export async function confirmPaymentAction(response: unknown) {
  return confirmPayment(response)
}
