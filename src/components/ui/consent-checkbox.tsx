import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils/format'

const policyLink = 'text-gold-ink underline underline-offset-2'

/** Terms and Privacy Policy links. They open in a new tab, so a half-filled form is kept. */
export function PolicyLinks() {
  return (
    <>
      <Link href="/policies/terms-of-service" target="_blank" rel="noreferrer" className={policyLink}>Terms</Link> and{' '}
      <Link href="/policies/privacy-policy" target="_blank" rel="noreferrer" className={policyLink}>Privacy Policy</Link>
    </>
  )
}

/**
 * The consent tick box. Controlled with `checked` and `onCheckedChange`, or left to the
 * form with `name` (it then posts "on" when ticked). The server checks it either way.
 */
export function ConsentCheckbox({
  id, name, checked, onCheckedChange, error, disabled, className, children,
}: {
  id: string
  name?: string
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
  error?: string
  disabled?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className={cn('flex items-start gap-3 text-sm leading-relaxed text-navy', disabled ? 'cursor-default opacity-60' : 'cursor-pointer')}>
        <input
          id={id}
          name={name}
          type="checkbox"
          required
          checked={checked}
          onChange={onCheckedChange ? (event) => onCheckedChange(event.target.checked) : undefined}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-1 size-4 shrink-0 cursor-pointer accent-navy"
        />
        <span>{children}</span>
      </label>
      {error && <p id={`${id}-error`} role="alert" className="mt-2 pl-7 text-xs text-crimson">{error}</p>}
    </div>
  )
}
