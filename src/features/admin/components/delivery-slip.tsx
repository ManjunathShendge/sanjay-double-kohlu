import { orderReceiptHtml, type EmailOrder } from '@/features/notifications/templates'

import type { PrintableOrder } from '../server/orders'

/**
 * One order on one printed page, in the store's receipt format: the same receipt the
 * new-order email shows, with the GST included and each item's photo.
 */
export function DeliverySlip({ order }: { order: PrintableOrder }) {
  const receipt: EmailOrder = {
    ...order,
    email: '',
    placedAt: order.createdAt.toISOString(),
    cashDue: order.cashDueMinor > 0,
  }
  return (
    <article
      className="mx-auto max-w-3xl break-after-page rounded-card border border-line bg-white p-8 print:max-w-none print:rounded-none print:border-0 print:p-0"
      // Built by the email template, which escapes every value from the order.
      dangerouslySetInnerHTML={{ __html: orderReceiptHtml(receipt) }}
    />
  )
}
