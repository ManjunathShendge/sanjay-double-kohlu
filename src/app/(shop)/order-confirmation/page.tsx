import type { Metadata } from 'next'

import { OrderConfirmationPage } from '@/features/checkout/components/order-confirmation-page'

export const metadata: Metadata = {
  title: 'Order Confirmation Preview',
  description: 'A frontend order confirmation preview.',
  robots: { index: false, follow: false },
}

export default function Page() {
  return <OrderConfirmationPage />
}
