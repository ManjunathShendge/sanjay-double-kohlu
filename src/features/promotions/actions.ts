'use server'

import { quoteCart } from './server/promotions'

export async function quoteCartAction(lines: unknown, couponCode: unknown) {
  return quoteCart(lines, couponCode)
}
