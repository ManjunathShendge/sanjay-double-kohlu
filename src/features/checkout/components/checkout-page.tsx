'use client'

import { ArrowLeft, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, type FormEvent } from 'react'

import { Container } from '@/components/ui/container'
import { useCart } from '@/features/cart/components/cart-provider'
import { createCheckoutDraftAction } from '@/features/checkout/actions'
import { formatINRMinor } from '@/lib/utils/format'

type Customer = {
  fullName: string
  email: string
  phone: string
  addressLine1: string
  addressLine2: string
  city: string
  state: string
  postalCode: string
  country: string
  deliveryNote: string
}
type Errors = Partial<Record<keyof Customer, string>>

const initial: Customer = {
  fullName: '',
  email: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  deliveryNote: '',
}

export function CheckoutPage() {
  const router = useRouter()
  const { lines, subtotalMinor, isHydrated, createPreview } = useCart()
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submissionError, setSubmissionError] = useState('')
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const hasUnavailable = lines.some((line) => !line.available)

  function update(name: keyof Customer, value: string) {
    setValues((current) => ({ ...current, [name]: value }))
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }))
  }

  function validate(): Errors {
    const next: Errors = {}
    if (!values.fullName.trim()) next.fullName = 'Enter your full name.'
    if (!values.email.trim()) next.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) next.email = 'Enter a valid email address.'
    if (!values.phone.trim()) next.phone = 'Enter your phone number.'
    else {
      const digits = values.phone.replace(/\D/g, '')
      if (digits.length < 7 || digits.length > 15) next.phone = 'Enter a valid phone number.'
    }
    if (!values.addressLine1.trim()) next.addressLine1 = 'Enter your address.'
    if (!values.city.trim()) next.city = 'Enter your city.'
    if (!values.state.trim()) next.state = 'Enter your state or region.'
    if (!values.postalCode.trim()) next.postalCode = 'Enter your postal code.'
    else if (values.country.trim().toLowerCase() === 'india' && !/^\d{6}$/.test(values.postalCode.trim())) next.postalCode = 'India postal codes must contain 6 digits.'
    if (!values.country.trim()) next.country = 'Enter your country.'
    return next
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    if (!lines.length || hasUnavailable) return
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      requestAnimationFrame(() => errorSummaryRef.current?.focus())
      return
    }
    setSubmitting(true)
    const customer = {
      ...values,
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      addressLine1: values.addressLine1.trim(),
      addressLine2: values.addressLine2.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      postalCode: values.postalCode.trim(),
      country: values.country.trim(),
      deliveryNote: values.deliveryNote.trim(),
    }
    let draftResult
    try {
      draftResult = await createCheckoutDraftAction(
        lines.map((line) => ({ sku: line.sku, quantity: line.quantity })),
      )
    } catch {
      setSubmissionError('Could not save the preview right now. Please try again.')
      setSubmitting(false)
      return
    }
    if (!draftResult.ok && draftResult.message !== 'Database checkout is not configured.') {
      setSubmissionError(draftResult.message)
      setSubmitting(false)
      return
    }
    const snapshot = createPreview(customer)
    if (snapshot) router.push('/order-confirmation')
    else {
      setSubmissionError('The checkout preview could not be created from the current cart.')
      setSubmitting(false)
    }
  }

  if (!isHydrated) return <Container className="py-16"><p role="status" className="text-sm text-muted">Restoring your cart…</p></Container>

  if (!lines.length) {
    return (
      <Container className="py-16 text-center">
        <h1 className="font-display text-5xl text-navy">No items to preview</h1>
        <p className="mt-3 text-sm text-muted">Add a product to your cart before starting checkout.</p>
        <Link href="/cart" className="mt-7 inline-flex h-14 items-center rounded-btn bg-navy px-8 text-[0.72rem] font-medium uppercase tracking-[0.18em] text-white">Return to cart</Link>
      </Container>
    )
  }

  const errorEntries = Object.entries(errors).filter(([, message]) => !!message)
  const field = (name: keyof Customer, label: string, options: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={name} className="mb-2 block text-xs font-medium text-navy">{label} <span aria-hidden>*</span></label>
      <input
        id={name}
        name={name}
        value={values[name]}
        onChange={(event) => update(name, event.target.value)}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        className="h-12 w-full rounded-btn border border-line bg-surface px-4 text-sm text-navy outline-none focus:border-gold"
        {...options}
      />
      {errors[name] && <p id={`${name}-error`} className="mt-2 text-xs text-crimson">{errors[name]}</p>}
    </div>
  )

  return (
    <Container className="py-8 md:py-14">
      <nav aria-label="Checkout progress" className="flex items-center justify-center text-[0.65rem] font-medium uppercase tracking-[0.16em] text-muted">
        <Link href="/cart" className="text-navy">Cart</Link>
        <span className="mx-3 h-px w-8 bg-gold sm:w-16" />
        <span className="text-navy">Checkout</span>
        <span className="mx-3 h-px w-8 bg-line sm:w-16" />
        <span>Confirmation</span>
      </nav>
      <Link href="/cart" className="mt-8 inline-flex min-h-11 items-center gap-2 text-sm text-gold-ink"><ArrowLeft aria-hidden className="size-4" /> Back to cart</Link>
      <div className="mt-5 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <form noValidate onSubmit={submit} className="min-w-0">
          {errorEntries.length > 0 && (
            <div ref={errorSummaryRef} tabIndex={-1} role="alert" className="mb-6 border-l-4 border-crimson bg-parchment px-5 py-4">
              <h2 className="font-medium text-navy">Please review {errorEntries.length === 1 ? 'this field' : 'these fields'}</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-crimson">
                {errorEntries.map(([name, message]) => <li key={name}><a href={`#${name}`} className="underline">{message}</a></li>)}
              </ul>
            </div>
          )}

          {hasUnavailable && (
            <div role="alert" className="mb-6 border-l-4 border-gold bg-parchment px-5 py-4 text-sm text-navy">
              Remove unavailable cart items before previewing an order.
            </div>
          )}
          {submissionError && (
            <div role="alert" className="mb-6 border-l-4 border-crimson bg-parchment px-5 py-4 text-sm text-navy">
              {submissionError}
            </div>
          )}

          <section aria-labelledby="contact-heading" className="border-b border-line pb-8">
            <h1 id="contact-heading" className="font-display text-4xl text-navy md:text-5xl">Checkout preview</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">This is a frontend preview. No order or payment will be created, and no form data will be sent.</p>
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
              {field('postalCode', 'Postal code', { required: true, inputMode: 'numeric', autoComplete: 'postal-code' })}
              {field('country', 'Country', { required: true, autoComplete: 'country-name' })}
              <div className="sm:col-span-2">
                <label htmlFor="deliveryNote" className="mb-2 block text-xs font-medium text-navy">Delivery note <span className="font-normal text-muted">(optional)</span></label>
                <textarea id="deliveryNote" name="deliveryNote" value={values.deliveryNote} onChange={(event) => update('deliveryNote', event.target.value)} rows={3} className="w-full resize-y rounded-btn border border-line bg-surface px-4 py-3 text-sm text-navy outline-none focus:border-gold" />
              </div>
            </div>
          </section>

          <button type="submit" disabled={submitting || hasUnavailable} className="mt-8 inline-flex h-14 w-full items-center justify-center gap-2 rounded-btn bg-navy px-6 text-[0.72rem] font-medium uppercase tracking-[0.18em] text-white disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? 'Preparing preview…' : 'Preview order confirmation'}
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
          <div className="mt-5 flex items-center justify-between border-t border-line pt-5">
            <span className="text-sm text-muted">Merchandise subtotal</span>
            <span className="font-display text-2xl text-navy">{formatINRMinor(subtotalMinor)}</span>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">Delivery and final charges are pending confirmation.</p>
          <div className="mt-5 flex items-start gap-2 border-t border-line pt-5 text-xs text-muted">
            <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-ink" />
            <span>No payment details are collected in this preview.</span>
          </div>
          <Link href="/cart" className="mt-5 inline-flex min-h-11 items-center text-sm text-gold-ink underline underline-offset-4">Edit selection</Link>
        </aside>
      </div>
    </Container>
  )
}
