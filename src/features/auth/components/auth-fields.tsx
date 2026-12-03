'use client'

import { Check, Eye, EyeOff, type LucideIcon } from 'lucide-react'
import { useState, type InputHTMLAttributes } from 'react'

import { cn } from '@/lib/utils/format'

import { MIN_PASSWORD_LENGTH, passwordStrength } from '../model'

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'onChange'> & {
  id: string
  label: string
  icon: LucideIcon
  value: string
  onValueChange: (value: string) => void
  error?: string
  /** Extra content under the input, such as a strength meter. */
  hint?: React.ReactNode
  /** Rendered at the right of the label row, such as "Forgot password?". */
  aside?: React.ReactNode
}

const inputClass =
  'peer h-13 w-full rounded-btn border bg-white/70 pl-11 text-base text-navy outline-none transition-[border-color,box-shadow,background-color] duration-300 placeholder:text-muted/70 hover:border-navy/40 focus:border-gold focus:bg-white focus:shadow-[0_0_0_4px_rgb(201_162_74/0.16)] aria-invalid:border-crimson/70 aria-invalid:focus:shadow-[0_0_0_4px_rgb(163_25_31/0.1)]'

export function AuthField({ id, label, icon: Icon, value, onValueChange, error, hint, aside, className, ...input }: FieldProps) {
  return (
    <div className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-label font-medium text-navy">{label}</label>
        {aside}
      </div>
      <div className="relative">
        <input
          id={id}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(inputClass, 'border-line pr-4')}
          {...input}
        />
        <Icon aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-muted transition-colors peer-focus:text-gold-ink" />
      </div>
      {error && <p id={`${id}-error`} className="mt-2 text-sm text-crimson">{error}</p>}
      {hint}
    </div>
  )
}

export function PasswordField(props: FieldProps) {
  const { id, label, icon: Icon, value, onValueChange, error, hint, aside, className, ...input } = props
  const [visible, setVisible] = useState(false)
  return (
    <div className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-label font-medium text-navy">{label}</label>
        {aside}
      </div>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={[error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined}
          className={cn(inputClass, 'border-line pr-13')}
          {...input}
        />
        <Icon aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-muted transition-colors peer-focus:text-gold-ink" />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-btn text-muted transition-colors hover:text-navy"
        >
          {visible ? <EyeOff aria-hidden className="size-4.5" /> : <Eye aria-hidden className="size-4.5" />}
        </button>
      </div>
      {error && <p id={`${id}-error`} className="mt-2 text-sm text-crimson">{error}</p>}
      {hint && <div id={`${id}-hint`}>{hint}</div>}
    </div>
  )
}

const barColour = ['bg-line', 'bg-crimson', 'bg-gold', 'bg-gold-ink', 'bg-navy'] as const

/** Four-segment meter with the rules a new password must meet. */
export function StrengthMeter({ password }: { password: string }) {
  const { score, label, checks } = passwordStrength(password)
  const rules = [
    { met: checks.length, text: `${MIN_PASSWORD_LENGTH}+ characters` },
    { met: checks.mixedCase, text: 'Upper & lower case' },
    { met: checks.number, text: 'A number' },
    { met: checks.symbol, text: 'A symbol' },
  ]
  return (
    <div className="mt-3">
      <div className="flex items-center gap-3">
        <div aria-hidden className="grid flex-1 grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((step) => (
            <span key={step} className="h-1 overflow-hidden rounded-full bg-line">
              <span className={cn('block h-full origin-left rounded-full transition-transform duration-500 ease-luxe', barColour[score], step <= score ? 'scale-x-100' : 'scale-x-0')} />
            </span>
          ))}
        </div>
        <span aria-live="polite" className="min-w-16 text-right text-micro font-medium uppercase tracking-[0.16em] text-muted">{label}</span>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
        {rules.map((rule) => (
          <li key={rule.text} className={cn('flex items-center gap-1.5 text-xs transition-colors duration-300', rule.met ? 'text-navy' : 'text-muted')}>
            <span className={cn('grid size-3.5 place-items-center rounded-full border transition-colors duration-300', rule.met ? 'border-gold-ink bg-gold-ink text-white' : 'border-line')}>
              {rule.met && <Check aria-hidden className="size-2.5" strokeWidth={3} />}
            </span>
            {rule.text}
            <span className="sr-only">{rule.met ? '(done)' : '(not yet)'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function FormAlert({ tone = 'error', children }: { tone?: 'error' | 'info'; children: React.ReactNode }) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn('rounded-btn border-l-4 px-4 py-3 text-sm leading-relaxed', tone === 'error' ? 'border-crimson bg-crimson/5 text-navy' : 'border-gold bg-gold-soft/60 text-navy')}>
      {children}
    </div>
  )
}
