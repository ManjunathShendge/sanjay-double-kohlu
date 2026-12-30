'use client'

import { useActionState } from 'react'

import { buttonClasses } from '@/components/ui/button'
import { ConsentCheckbox, PolicyLinks } from '@/components/ui/consent-checkbox'
import { Select } from '@/components/ui/select'
import { submitEnquiryAction } from '../actions'
import { ENQUIRY_TOPICS, type EnquiryInput, type EnquiryState } from '../enquiry-model'

const field = 'mt-2 min-h-12 w-full border border-line bg-surface px-4 py-3 text-base text-navy'
const TOPIC_OPTIONS = ENQUIRY_TOPICS.map((topic) => ({ value: topic, label: topic }))
const initial: EnquiryState = { status: 'idle', message: '' }

function FieldError({ name, state }: { name: keyof EnquiryInput; state: EnquiryState }) {
  const message = state.errors?.[name]
  return message ? <span id={`${name}-error`} className="mt-2 block text-xs text-crimson">{message}</span> : null
}

export function ContactForm() {
  const [state, action, pending] = useActionState(submitEnquiryAction, initial)
  const invalid = (name: keyof EnquiryInput) => ({
    'aria-invalid': Boolean(state.errors?.[name]),
    'aria-describedby': state.errors?.[name] ? `${name}-error` : undefined,
  })

  if (state.status === 'success') {
    return (
      <div role="status" className="border border-line bg-parchment/30 p-6 sm:p-9">
        <p className="text-xs uppercase tracking-[0.22em] text-gold-ink">Message sent</p>
        <h2 className="mt-3 font-display text-4xl text-navy">Thank you.</h2>
        <p className="mt-4 text-sm leading-relaxed text-muted">{state.message}</p>
      </div>
    )
  }

  return (
    <form action={action} className="relative border border-line bg-parchment/30 p-6 sm:p-9">
      <p className="text-xs uppercase tracking-[0.22em] text-gold-ink">Start a conversation</p>
      <h2 className="mt-3 font-display text-4xl text-navy">How can we help?</h2>
      <p className="mt-4 text-sm leading-relaxed text-muted">Send us a message and we will reply by email.</p>
      {state.status === 'error' && <p role="alert" className="mt-5 border-l-4 border-crimson bg-parchment px-4 py-3 text-sm text-navy">{state.message}</p>}
      {/* Hidden from people; catches automated spam. */}
      <div aria-hidden className="absolute left-[-9999px] h-0 overflow-hidden">
        <label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <label className="text-sm text-navy">Your name <span className="text-muted">(required)</span><input name="name" required maxLength={100} autoComplete="name" className={field} {...invalid('name')} /><FieldError name="name" state={state} /></label>
        <label className="text-sm text-navy">Email <span className="text-muted">(required)</span><input name="email" type="email" required maxLength={254} autoComplete="email" className={field} {...invalid('email')} /><FieldError name="email" state={state} /></label>
        <label className="text-sm text-navy">Phone <span className="text-muted">(optional)</span><input name="phone" type="tel" maxLength={20} autoComplete="tel" className={field} {...invalid('phone')} /><FieldError name="phone" state={state} /></label>
        <Select name="topic" label="Enquiry type" options={TOPIC_OPTIONS} defaultValue={ENQUIRY_TOPICS[0]} size="lg" labelClassName="text-sm text-navy" />
      </div>
      <label className="mt-5 block text-sm text-navy">Your message <span className="text-muted">(required)</span><textarea name="message" required minLength={10} maxLength={3000} rows={5} className={`${field} resize-y`} placeholder="Tell us what you would like to know..." {...invalid('message')} /><FieldError name="message" state={state} /></label>
      <ConsentCheckbox id="consent" name="consent" error={state.errors?.consent} className="mt-5">
        I agree to the <PolicyLinks />, and to my details being used to reply to my message.
      </ConsentCheckbox>
      <button type="submit" disabled={pending} className={buttonClasses('navy', 'lg', 'mt-6 w-full cursor-pointer disabled:opacity-60 sm:w-auto')}>{pending ? 'Sending…' : 'Send message'}</button>
    </form>
  )
}
