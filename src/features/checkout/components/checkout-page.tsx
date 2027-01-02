'use client'

import { ArrowLeft, Banknote, CreditCard, ShieldCheck, Truck } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import { ConsentCheckbox, PolicyLinks } from '@/components/ui/consent-checkbox'
import { Container } from '@/components/ui/container'
import { useCart } from '@/features/cart/components/cart-provider'
import { confirmPaymentAction, startCheckoutAction } from '@/features/checkout/actions'
import {
  EMPTY_CUSTOMER,
  normalizeCustomer,
  validateCustomer,
  type CheckoutCustomer,
  type CheckoutErrors,
} from '@/features/checkout/model'
import { codUnavailableReason, gstLabel, includedGst, SHIPPING_FLAT_MINOR, type PaymentMethod } from '@/features/orders/model'
import { openRazorpayCheckout } from '@/features/payments/components/razorpay-checkout'
import { CouponField, OfferRows, offerSavings, useCartQuote } from '@/features/promotions/components/coupon'
import { checkPincodeAction } from '@/features/shipping/actions'
import { normalizePincode, type PincodeCheck } from '@/features/shipping/pincodes'
import { readSavedPincode, savePincode } from '@/features/shipping/saved-pincode'
import { CONSENT_REQUIRED } from '@/lib/consent'
import { formatINRMinor, formatINRPaise } from '@/lib/utils/format'

type Customer = CheckoutCustomer
type Errors = CheckoutErrors

export function CheckoutPage() {
  const router = useRouter()
  const { lines, subtotalMinor, isHydrated, clear, flushPendingSaves, couponCode } = useCart()
  const { quote, pending: quotePending, refresh: refreshQuote } = useCartQuote()
  // The pincode checked on a product page carries over. The form only renders after the cart hydrates.
  const [values, setValues] = useState<Customer>(() => ({ ...EMPTY_CUSTOMER, postalCode: readSavedPincode() }))
  const [delivery, setDelivery] = useState<PincodeCheck | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submissionError, setSubmissionError] = useState('')
  const [chosenMethod, setPaymentMethod] = useState<PaymentMethod>('online')
  const [consent, setConsent] = useState(false)
  const [consentError, setConsentError] = useState('')
  const hasUnavailable = lines.some((line) => !line.available)
  // A check result only counts while it matches the pincode currently in the field.
  const deliveryHere = delivery && delivery.status !== 'invalid' && delivery.pincode === normalizePincode(values.postalCode) ? delivery : null
  const totalMinor = subtotalMinor + SHIPPING_FLAT_MINOR - offerSavings(quote)
  // Prices include GST; this shows how much of the total it is.
  const taxes = includedGst(
    lines.filter((line) => line.available).map((line) => ({ amountMinor: line.lineTotalMinor, ratePercent: line.product?.gstRatePercent })),
    quote?.itemDiscountMinor,
  )
  const codProblem = codUnavailableReason(totalMinor)
  // A cart that grows past the COD limit falls back to paying online.
  const paymentMethod: PaymentMethod = codProblem ? 'online' : chosenMethod

  function update(name: keyof Customer, value: string) {
    setValues((current) => ({ ...current, [name]: value }))
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }))
  }

  /** Tells the shopper straight away whether we deliver to the pincode they typed. */
  async function checkPostalCode() {
    const pincode = normalizePincode(values.postalCode)
    if (!pincode || values.country.trim().toLowerCase() !== 'india') return
    try {
      const result = await checkPincodeAction(pincode)
      setDelivery(result)
      if (result.status === 'available') savePincode(pincode)
    } catch {
      // The server checks again when paying, so a failed preview is not fatal.
    }
  }

  /** Shows each error under its field and moves focus to the first one, which reads its message out. */
  function showErrors(next: Errors) {
    setErrors(next)
    const first = Object.keys(next).find((name) => next[name as keyof Customer])
    if (first) requestAnimationFrame(() => document.getElementById(first)?.focus())
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    if (!lines.length || hasUnavailable || quotePending) return
    const customer = normalizeCustomer(values)
    const nextErrors = validateCustomer(customer)
    if (!nextErrors.postalCode && deliveryHere?.status === 'unavailable') nextErrors.postalCode = deliveryHere.message
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      showErrors(nextErrors)
      return
    }
    if (!consent) {
      setConsentError(CONSENT_REQUIRED)
      document.getElementById('consent')?.focus()
      return
    }
    setSubmitting(true)
    setSubmissionError('')

    try {
      // Checkout compares these lines with the saved cart, so save any last quantity tap first.
      await flushPendingSaves()
      const started = await startCheckoutAction(
        customer,
        lines.map((line) => ({ sku: line.sku, quantity: line.quantity })),
        // The server re-prices the offers and stops if this is not the total on screen.
        { couponCode, expectedTotalMinor: totalMinor, paymentMethod, consent },
      )
      if (!started.ok) {
        setSubmissionError(started.message)
        refreshQuote()
        if (started.errors) showErrors(started.errors)
        setSubmitting(false)
        return
      }
      if (started.paymentMethod === 'cod') {
        clear()
        router.push(`/order-confirmation?order=${encodeURIComponent(started.orderNumber)}`)
        return
      }

      const { payment } = started
      const outcome = await openRazorpayCheckout({
        key: payment.keyId,
        order_id: payment.razorpayOrderId,
        amount: payment.amountMinor,
        currency: payment.currency,
        name: 'Sanjay Kohlu Wale India Private Limited',
        description: `Order ${started.orderNumber}`,
        timeout: payment.timeoutSeconds,
        prefill: payment.prefill,
        theme: { color: '#13205a' },
      }, (message) => setSubmissionError(`${message} You can try again or use another payment method.`))

      if (outcome.status === 'dismissed') {
        setSubmissionError('Payment was not completed. Your cart is saved; you can try again.')
        setSubmitting(false)
        return
      }

      const confirmed = await confirmPaymentAction({
        razorpayOrderId: outcome.response.razorpay_order_id,
        razorpayPaymentId: outcome.response.razorpay_payment_id,
        signature: outcome.response.razorpay_signature,
      })
      if (!confirmed.ok) {
        setSubmissionError(`${confirmed.message} Order reference: ${started.orderNumber}.`)
        setSubmitting(false)
        return
      }
      clear()
      router.push(`/order-confirmation?order=${encodeURIComponent(confirmed.orderNumber)}`)
    } catch {
      setSubmissionError(paymentMethod === 'cod' ? 'Something went wrong while placing your order. Please try again.' : 'Something went wrong while starting the payment. Please try again.')
      setSubmitting(false)
    }
  }

  if (!isHydrated) return <Container className="py-16"><p role="status" className="text-sm text-muted">Restoring your cart…</p></Container>

  if (!lines.length) {
    return (
      <Container className="py-16 text-center">
        <h1 className="font-display text-5xl text-navy">Your cart is empty</h1>
        <p className="mt-3 text-sm text-muted">Add a product to your cart before starting checkout.</p>
        <Link href="/cart" className="mt-7 inline-flex h-14 items-center rounded-btn bg-navy px-8 text-label font-medium uppercase tracking-[0.18em] text-white">Return to cart</Link>
      </Container>
    )
  }

  const fieldError = (name: keyof Customer) =>
    errors[name] ?? (name === 'postalCode' && deliveryHere?.status === 'unavailable' ? deliveryHere.message : undefined)
  const field = (name: keyof Customer, label: string, options: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={name} className="mb-2 block text-xs font-medium text-navy">{label} <span aria-hidden>*</span></label>
      <input
        id={name}
        name={name}
        value={values[name]}
        onChange={(event) => update(name, event.target.value)}
        aria-invalid={!!fieldError(name)}
        aria-describedby={fieldError(name) ? `${name}-error` : undefined}
        className="h-12 w-full rounded-btn border border-line bg-surface px-4 text-sm text-navy outline-none focus:border-gold"
        {...options}
      />
      {fieldError(name) && <p id={`${name}-error`} className="mt-2 text-xs text-crimson">{fieldError(name)}</p>}
      {name === 'postalCode' && !fieldError(name) && deliveryHere?.status === 'available' && (
        <p role="status" className="mt-2 flex items-center gap-1.5 text-xs text-navy">
          <Truck aria-hidden className="size-3.5 text-gold-ink" />
          We deliver to {deliveryHere.pincode}.{deliveryHere.estimate ? ` Delivery time: ${deliveryHere.estimate}.` : ''}
        </p>
      )}
    </div>
  )

  return (
    <Container className="py-8 md:py-14">
      <nav aria-label="Checkout progress" className="flex items-center justify-center text-eyebrow font-medium uppercase tracking-[0.16em] text-muted">
        <Link href="/cart" className="text-navy">Cart</Link>
        <span className="mx-3 h-px w-8 bg-gold sm:w-16" />
        <span className="text-navy">Checkout</span>
        <span className="mx-3 h-px w-8 bg-line sm:w-16" />
        <span>Confirmation</span>
      </nav>
      <Link href="/cart" className="mt-8 inline-flex min-h-11 items-center gap-2 text-sm text-gold-ink"><ArrowLeft aria-hidden className="size-4" /> Back to cart</Link>
      <div className="mt-5 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <form noValidate onSubmit={submit} className="min-w-0">
          {hasUnavailable && (
            <div role="alert" className="mb-6 border-l-4 border-gold bg-parchment px-5 py-4 text-sm text-navy">
              Remove unavailable cart items before paying.
            </div>
          )}
          {submissionError && (
            <div role="alert" className="mb-6 border-l-4 border-crimson bg-parchment px-5 py-4 text-sm text-navy">
              {submissionError}
            </div>
          )}

          <section aria-labelledby="contact-heading" className="border-b border-line pb-8">
            <h1 id="contact-heading" className="font-display text-4xl text-navy md:text-5xl">Checkout</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">Enter your delivery details, then pay securely online with Razorpay or choose cash on delivery.</p>
            <div className="mt-7 grid gap-5 sm:grid-cols-2">
              {field('fullName', 'Full name', { required: true, autoComplete: 'name' })}
              {field('email', 'Email', { required: true, type: 'email', inputMode: 'email', autoComplete: 'email' })}
              {field('phone', 'Phone', { required: true, type: 'tel', inputMode: 'tel', autoComplete: 'tel' })}
            </div>
          </section>

          <section aria-labelledby="address-heading" className="pt-8">
            <h2 id="address-heading" className="font-display text-3xl text-navy">Delivery address</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">{field('addressLine1', 'Address line 1', { required: true, autoComplete: 'address-line1' })}</div>
              <div className="sm:col-span-2">
                <label htmlFor="addressLine2" className="mb-2 block text-xs font-medium text-navy">Address line 2 <span className="font-normal text-muted">(optional)</span></label>
                <input id="addressLine2" name="addressLine2" value={values.addressLine2} onChange={(event) => update('addressLine2', event.target.value)} autoComplete="address-line2" className="h-12 w-full rounded-btn border border-line bg-surface px-4 text-sm text-navy outline-none focus:border-gold" />
              </div>
              {field('city', 'City', { required: true, autoComplete: 'address-level2' })}
              {field('state', 'State / region', { required: true, autoComplete: 'address-level1' })}
              {field('postalCode', 'Pincode', { required: true, inputMode: 'numeric', autoComplete: 'postal-code', maxLength: 7, onBlur: checkPostalCode })}
              {field('country', 'Country', { required: true, autoComplete: 'country-name' })}
              <div className="sm:col-span-2">
                <label htmlFor="deliveryNote" className="mb-2 block text-xs font-medium text-navy">Delivery note <span className="font-normal text-muted">(optional)</span></label>
                <textarea id="deliveryNote" name="deliveryNote" value={values.deliveryNote} onChange={(event) => update('deliveryNote', event.target.value)} rows={3} className="w-full resize-y rounded-btn border border-line bg-surface px-4 py-3 text-sm text-navy outline-none focus:border-gold" />
              </div>
            </div>
          </section>

          <fieldset className="mt-8 border-t border-line pt-8">
            <legend className="font-display text-3xl text-navy">Payment</legend>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {([
                { method: 'online', icon: CreditCard, title: 'Pay online', detail: 'UPI, card, net banking or wallet, through Razorpay.' },
                { method: 'cod', icon: Banknote, title: 'Cash on delivery', detail: codProblem ?? 'Pay in cash when your order arrives.' },
              ] as const).map(({ method, icon: Icon, title, detail }) => {
                const disabled = method === 'cod' && !!codProblem
                return (
                  <label key={method} className={`flex gap-3 rounded-btn border p-4 transition-colors ${paymentMethod === method ? 'border-gold bg-parchment' : 'border-line bg-surface'} ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-gold'}`}>
                    <input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method} disabled={disabled}
                      onChange={() => setPaymentMethod(method)} className="mt-1 size-4 shrink-0 accent-navy" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 text-sm font-medium text-navy"><Icon aria-hidden className="size-4 text-gold-ink" />{title}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted">{detail}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          <ConsentCheckbox id="consent" checked={consent} error={consentError} className="mt-8"
            onCheckedChange={(checked) => { setConsent(checked); setConsentError('') }}>
            I agree to the <PolicyLinks />, and to my details being used to deliver this order and contact me about it.
          </ConsentCheckbox>

          <button type="submit" disabled={submitting || hasUnavailable || quotePending} className="mt-6 inline-flex h-14 w-full items-center justify-center gap-2 rounded-btn bg-navy px-6 text-label font-medium uppercase tracking-[0.18em] text-white disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? (paymentMethod === 'cod' ? 'Placing order…' : 'Processing payment…') : quotePending ? 'Updating offers…'
              : paymentMethod === 'cod' ? `Place order · ${formatINRMinor(totalMinor)}` : `Pay ${formatINRMinor(totalMinor)}`}
          </button>
        </form>

        <aside aria-labelledby="checkout-summary" className="rounded-card border border-line bg-surface p-6 lg:sticky lg:top-28">
          <h2 id="checkout-summary" className="font-display text-3xl text-navy">Order summary</h2>
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {lines.map((line) => (
              <li key={line.sku} className="flex justify-between gap-4 py-4 text-sm">
                <span className="min-w-0 text-muted"><span className="text-navy">{line.product?.name ?? 'Unavailable item'}</span>{line.variant && <span className="mt-1 block text-xs">{line.variant.label} × {line.quantity}</span>}</span>
                {line.available && <span className="shrink-0 font-medium text-navy">{formatINRMinor(line.lineTotalMinor)}</span>}
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex items-center justify-between"><dt className="text-muted">Subtotal</dt><dd className="text-navy">{formatINRMinor(subtotalMinor)}</dd></div>
            <OfferRows deductions={quote?.deductions} />
            <div className="flex items-center justify-between"><dt className="text-muted">Delivery</dt><dd className="text-navy">{SHIPPING_FLAT_MINOR === 0 ? 'Free' : formatINRMinor(SHIPPING_FLAT_MINOR)}</dd></div>
            {taxes.map((row) => (
              <div key={row.ratePercent} className="flex items-start justify-between gap-4">
                <dt className="text-muted">Tax <span className="block text-xs">({gstLabel(row.ratePercent, values.state)}, included)</span></dt>
                <dd className="text-navy">{formatINRPaise(row.taxMinor)}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-5">
            <span className="text-sm text-muted">Total{taxes.length > 0 && <span className="block text-xs">Inclusive of GST</span>}</span>
            <span className="font-display text-2xl text-navy">{formatINRMinor(totalMinor)}</span>
          </div>
          <CouponField quote={quote} pending={quotePending} />
          <div className="mt-5 flex items-start gap-2 border-t border-line pt-5 text-xs text-muted">
            <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-ink" />
            <span>Online payments are processed by Razorpay. Card and bank details are never sent to this store.</span>
          </div>
          <Link href="/cart" className="mt-5 inline-flex min-h-11 items-center text-sm text-gold-ink underline underline-offset-4">Edit selection</Link>
        </aside>
      </div>
    </Container>
  )
}
