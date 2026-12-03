import type { Metadata } from 'next'

import { CheckoutPage } from '@/features/checkout/components/checkout-page'

export const metadata: Metadata = {
  title: 'Checkout',
  description: 'Enter delivery details and pay securely.',
  robots: { index: false, follow: false },
}

export default function Page() {
  return <CheckoutPage />
}
