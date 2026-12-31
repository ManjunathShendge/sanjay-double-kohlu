'use client'

import { useActionState } from 'react'

import { buttonClasses } from '@/components/ui/button'
import { ConsentCheckbox, PolicyLinks } from '@/components/ui/consent-checkbox'
import { lookupOrderAction, type OrderLookupState } from '../actions'

const field = 'mt-2 min-h-12 w-full border border-line bg-surface px-4 py-3 text-base text-navy'
const initial: OrderLookupState = { message: '' }

export function OrderLookupForm({ orderNumber = '' }: { orderNumber?: string }) {
  const [state, action, pending] = useActionState(lookupOrderAction, initial)
  const invalid = (name: 'orderNumber' | 'contact') => ({
    'aria-invalid': Boolean(state.errors?.[name]),
    'aria-describedby': state.errors?.[name] ? `${name}-error` : undefined,
  })
  const error = (name: 'orderNumber' | 'contact') =>
    state.errors?.[name] ? <span id={`${name}-error`} className="mt-2 block text-xs text-crimson">{state.errors[name]}</span> : null

  return (
    <form action={action} className="border border-line bg-parchment/30 p-6 sm:p-9">
      {state.message && <p role="alert" className="mb-6 border-l-4 border-crimson bg-parchment px-4 py-3 text-sm text-navy">{state.message}</p>}
      <div className="grid gap-5">
        <label className="text-sm text-navy">Order number
          <input name="orderNumber" required maxLength={40} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="SDK-7Q4M9XKP"
            defaultValue={state.values?.orderNumber ?? orderNumber} className={`${field} uppercase tracking-wider`} {...invalid('orderNumber')} />
          {error('orderNumber')}
        </label>
        <label className="text-sm text-navy">Email or phone number <span className="text-muted">(as given at checkout)</span>
          <input name="contact" required maxLength={254} autoComplete="email" spellCheck={false}
            defaultValue={state.values?.contact ?? ''} className={field} {...invalid('contact')} />
          {error('contact')}
        </label>
      </div>
      <ConsentCheckbox id="consent" name="consent" error={state.errors?.consent} className="mt-6">
        I agree to the <PolicyLinks />, and to my details being used to find my order.
      </ConsentCheckbox>
      <button type="submit" disabled={pending} className={buttonClasses('navy', 'lg', 'mt-7 w-full cursor-pointer disabled:opacity-60')}>{pending ? 'Finding your order…' : 'Track order'}</button>
    </form>
  )
}
