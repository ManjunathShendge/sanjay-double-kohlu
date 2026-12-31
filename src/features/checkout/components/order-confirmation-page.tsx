import { Check, Clock, PackageCheck } from 'lucide-react'
import Link from 'next/link'

import { Container } from '@/components/ui/container'
import { ButtonLink } from '@/components/ui/button'
import { FULFILMENT_LABEL, isOrderNumber, ORDER_STATUS_LABEL } from '@/features/orders/model'
import { OrderTracker } from '@/features/orders/components/order-tracker'
import { getViewableOrder } from '@/features/orders/server/queries'
import { OfferRows } from '@/features/promotions/components/coupon'
import { formatINRMinor } from '@/lib/utils/format'

const HEADINGS = {
  paid: { eyebrow: 'Order confirmed', title: 'Thank you for your order', body: 'Your payment was received. Track each step of your delivery below.' },
  pending_payment: { eyebrow: 'Confirming payment', title: 'We are confirming your payment', body: 'This usually takes a few seconds. Refresh this page shortly. If money was debited, your order will be confirmed automatically.' },
  cancelled: { eyebrow: 'Payment not completed', title: 'This order was not paid', body: 'No payment was taken for this order. Your cart may still have your items.' },
  expired: { eyebrow: 'Payment not completed', title: 'This order was not paid', body: 'The payment window closed before a payment was received. Your cart may still have your items.' },
} as const

export async function OrderConfirmationPage({ orderNumber, accessKey }: { orderNumber: unknown; accessKey: unknown }) {
  const order = await getViewableOrder(orderNumber, accessKey)

  if (!order) {
    return (
      <Container className="py-16 text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-full border border-line bg-surface text-navy">
          <PackageCheck aria-hidden className="size-7" />
        </div>
        <h1 className="mt-6 font-display text-4xl text-navy md:text-5xl">Order not found</h1>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-muted">Open the link in your order email, or find your order with its number and the email or phone number used at checkout. If you need help, contact us with your order number.</p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href={`/track${isOrderNumber(orderNumber) ? `?order=${orderNumber}` : ''}`} variant="navy" size="lg">Find your order</ButtonLink>
          <ButtonLink href="/account" variant="outline" size="lg">My account</ButtonLink>
        </div>
      </Container>
    )
  }

  const isPaid = order.status === 'paid'
  const cod = order.paymentMethod === 'cod'
  const heading = isPaid && cod
    ? { ...HEADINGS.paid, body: order.cashCollected ? 'Paid in cash on delivery. Thank you for shopping with us.' : `Please keep ${formatINRMinor(order.totalMinor)} in cash ready for the delivery person. Track each step of your delivery below.` }
    : cod && order.status === 'cancelled'
      ? { eyebrow: 'Order cancelled', title: 'This order was cancelled', body: 'This cash on delivery order was cancelled and nothing is due. Contact us if you think this is a mistake.' }
      : HEADINGS[order.status]
  return (
    <Container className="py-10 md:py-16">
      <nav aria-label="Checkout progress" className="flex items-center justify-center text-eyebrow font-medium uppercase tracking-[0.16em] text-muted">
        <span className="text-navy">Cart</span>
        <span className="mx-3 h-px w-8 bg-gold sm:w-16" />
        <span className="text-navy">Checkout</span>
        <span className="mx-3 h-px w-8 bg-gold sm:w-16" />
        <span className="text-navy">Confirmation</span>
      </nav>

      <div className="mx-auto mt-10 max-w-4xl text-center">
        <div className={`mx-auto grid size-16 place-items-center rounded-full ${isPaid ? 'bg-gold text-navy-ink' : 'border border-line bg-surface text-navy'}`}>
          {isPaid ? <Check aria-hidden className="size-7" strokeWidth={1.8} /> : <Clock aria-hidden className="size-7" strokeWidth={1.8} />}
        </div>
        <p className="mt-6 text-xs uppercase tracking-[0.22em] text-gold-ink">{heading.eyebrow}</p>
        <h1 className="mt-3 font-display text-5xl leading-tight text-navy md:text-6xl">{heading.title}</h1>
        <p role="status" className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-muted">{heading.body}</p>
      </div>

      <div className="mx-auto mt-10 max-w-4xl rounded-card border border-line bg-surface p-5 md:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-end">
          <div className="text-left">
            <p className="text-xs uppercase tracking-[0.18em] text-muted">Order number</p>
            <p className="mt-2 font-medium text-navy">{order.orderNumber}</p>
          </div>
          <p className="text-xs text-muted sm:text-right">Status: {isPaid ? FULFILMENT_LABEL[order.fulfilment] : ORDER_STATUS_LABEL[order.status]}</p>
        </div>
        {isPaid && <OrderTracker status={order.fulfilment} delivery={order.delivery} shipment={order.shipment} />}

        <div className="grid gap-8 pt-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <section aria-labelledby="order-items">
            <h2 id="order-items" className="font-display text-3xl text-navy">Your products</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {order.items.map((item) => (
                <li key={item.sku} className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    {item.productSlug
                      ? <Link href={`/products/${item.productSlug}`} className="text-sm font-medium text-navy hover:underline">{item.productName}</Link>
                      : <p className="text-sm font-medium text-navy">{item.productName}</p>}
                    <p className="mt-1 text-xs text-muted">{item.variantLabel} × {item.quantity}</p>
                    <p className="mt-1 text-xs text-muted">{formatINRMinor(item.unitPriceMinor)} each</p>
                  </div>
                  <p className="shrink-0 text-sm font-medium text-navy">{formatINRMinor(item.lineTotalMinor)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="text-navy">{formatINRMinor(order.subtotalMinor)}</dd></div>
              <OfferRows deductions={order.offers} />
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="text-navy">{order.shippingMinor === 0 ? 'Free' : formatINRMinor(order.shippingMinor)}</dd></div>
            </dl>
            <div className="mt-4 flex justify-between border-t border-line pt-5">
              <span className="text-sm text-muted">{isPaid && cod ? (order.cashCollected ? 'Total paid in cash' : 'To pay on delivery') : isPaid ? 'Total paid' : 'Order total'}</span>
              <span className="font-display text-2xl text-navy">{formatINRMinor(order.totalMinor)}</span>
            </div>
          </section>

          <aside aria-labelledby="address-summary" className="rounded-card border border-line p-5">
            <h2 id="address-summary" className="font-display text-2xl text-navy">Delivery address</h2>
            <address className="mt-3 text-sm not-italic leading-relaxed text-muted">
              <span className="font-medium text-navy">{order.fullName}</span><br />
              {order.address.addressLine1}<br />
              {order.address.addressLine2 && <>{order.address.addressLine2}<br /></>}
              {order.address.city}, {order.address.state} {order.address.postalCode}<br />
              {order.address.country}
            </address>
            <dl className="mt-5 border-t border-line pt-4 text-xs">
              <dt className="text-muted">Email</dt><dd className="mt-1 break-all text-navy">{order.email}</dd>
              <dt className="mt-3 text-muted">Phone</dt><dd className="mt-1 text-navy">{order.phone}</dd>
              {order.deliveryNote && <><dt className="mt-3 text-muted">Delivery note</dt><dd className="mt-1 text-navy">{order.deliveryNote}</dd></>}
            </dl>
          </aside>
        </div>
      </div>

      <div className="mx-auto mt-7 flex max-w-4xl flex-col justify-between gap-3 sm:flex-row">
        {isPaid
          ? <ButtonLink href="/account" variant="outline" size="lg">My account</ButtonLink>
          : <Link href="/cart" className="inline-flex min-h-11 items-center justify-center rounded-btn border border-navy px-6 text-label font-medium uppercase tracking-[0.18em] text-navy">Return to cart</Link>}
        <ButtonLink href="/collections/all" variant="navy" size="lg">Continue shopping</ButtonLink>
      </div>
    </Container>
  )
}
