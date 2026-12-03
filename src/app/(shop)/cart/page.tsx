import type { Metadata } from 'next'

import { CartPage } from '@/features/cart/components/cart-page'

export const metadata: Metadata = {
  title: 'Cart',
  description: 'Review the items in your cart.',
  robots: { index: false, follow: false },
}

export default function Page() {
  return <CartPage />
}
