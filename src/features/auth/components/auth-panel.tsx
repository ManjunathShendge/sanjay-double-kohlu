'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Loader2, Lock, Mail, MailCheck, User } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from 'react'

import { ConsentCheckbox, PolicyLinks } from '@/components/ui/consent-checkbox'
import { CONSENT_REQUIRED } from '@/lib/consent'
import { cn } from '@/lib/utils/format'

import {
  requestPasswordResetAction,
  resendConfirmationAction,
  signInWithPasswordAction,
  signUpAction,
  type AuthResult,
} from '../actions'
import { validateEmailOnly, validateSignIn, validateSignUp, type AuthFieldErrors, type AuthMode } from '../model'
import { AuthField, FormAlert, PasswordField, StrengthMeter } from './auth-fields'
import { GoogleSignIn } from './google-sign-in'

type View = AuthMode | 'forgot' | 'check-inbox' | 'reset-sent'

const tabs: Array<{ mode: AuthMode; label: string }> = [
  { mode: 'signin', label: 'Sign in' },
  { mode: 'signup', label: 'Create account' },
]

const heading: Record<View, { title: string; text: string }> = {
  signin: { title: 'Welcome back', text: 'Sign in to track orders and check out faster.' },
  signup: { title: 'Join the family', text: 'Create your account in under a minute.' },
  forgot: { title: 'Reset your password', text: 'Enter your email and we will send you a secure link.' },
  'check-inbox': { title: 'Check your inbox', text: 'One last step to finish creating your account.' },
  'reset-sent': { title: 'Check your inbox', text: 'Your reset link is on its way.' },
}

const RESEND_COOLDOWN_SECONDS = 60

/**
 * The sign-in card: tabs for signing in and creating an account with email and
 * password, plus forgot-password and confirmation screens. Google sign-in shows
 * when it is switched on in Supabase.
 */
export function AuthPanel({
  initialMode, returnTo, enabled, googleEnabled, initialError,
}: {
  initialMode: AuthMode
  returnTo: string
  enabled: boolean
  googleEnabled: boolean
  initialError?: string
}) {
  const router = useRouter()
  const id = useId()
  const reduceMotion = useReducedMotion() ?? false
  const [view, setView] = useState<View>(initialMode)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // One tick covers both tabs and Google, so switching tabs does not ask again.
  const [consent, setConsent] = useState(false)
  const [errors, setErrors] = useState<AuthFieldErrors>({})
  const [message, setMessage] = useState(initialError ?? '')
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [notice, setNotice] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [pending, startTransition] = useTransition()
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const headingRef = useRef<HTMLHeadingElement>(null)
  const activeTab: AuthMode = view === 'signup' ? 'signup' : 'signin'

  // Counts down the "send again" button after an email goes out.
  useEffect(() => {
    if (!cooldown) return
    const timer = window.setTimeout(() => setCooldown((seconds) => seconds - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  function go(next: View) {
    setView(next)
    setErrors({})
    setMessage('')
    setNotice('')
    setUnconfirmed(false)
    setPassword('')
    // Keep the tab shareable without a server round trip.
    if (next === 'signin' || next === 'signup') {
      const url = new URL(window.location.href)
      if (next === 'signup') url.searchParams.set('mode', 'signup')
      else url.searchParams.delete('mode')
      url.searchParams.delete('error')
      window.history.replaceState(window.history.state, '', url)
    }
    if (next !== 'signin' && next !== 'signup') requestAnimationFrame(() => headingRef.current?.focus())
  }

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
    go(tabs[nextIndex].mode)
    tabRefs.current[nextIndex]?.focus()
  }

  /** Runs a server action and applies its errors, or calls `done` on success. */
  function run(action: () => Promise<AuthResult>, done: (result: Extract<AuthResult, { ok: true }>) => void) {
    setMessage('')
    setNotice('')
    startTransition(async () => {
      try {
        const result = await action()
        if (!result.ok) {
          setErrors(result.errors ?? {})
          setMessage(result.errors && Object.keys(result.errors).length ? '' : result.message)
          setUnconfirmed(Boolean(result.unconfirmed))
          return
        }
        setErrors({})
        done(result)
      } catch {
        setMessage('Could not connect. Please check your connection and try again.')
      }
    })
  }

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { errors: next } = validateSignIn({ email, password, consent })
    setErrors(next)
    if (Object.keys(next).length) return
    run(() => signInWithPasswordAction({ email, password, consent, returnTo }), (result) => {
      router.replace(result.redirectTo ?? returnTo)
      router.refresh()
    })
  }

  function signUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { errors: next } = validateSignUp({ fullName, email, password, consent })
    setErrors(next)
    if (Object.keys(next).length) return
    run(() => signUpAction({ fullName, email, password, consent, returnTo }), (result) => {
      if (result.redirectTo) {
        router.replace(result.redirectTo)
        router.refresh()
        return
      }
      setPassword('')
      setCooldown(RESEND_COOLDOWN_SECONDS)
      setView('check-inbox')
      requestAnimationFrame(() => headingRef.current?.focus())
    })
  }

  function forgot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { error } = validateEmailOnly(email)
    setErrors(error ? { email: error } : {})
    if (error) return
    run(() => requestPasswordResetAction({ email }), () => {
      setCooldown(RESEND_COOLDOWN_SECONDS)
      setView('reset-sent')
      requestAnimationFrame(() => headingRef.current?.focus())
    })
  }

  function resend() {
    run(() => resendConfirmationAction({ email, returnTo }), () => {
      setCooldown(RESEND_COOLDOWN_SECONDS)
      setUnconfirmed(false)
      setNotice(`We sent a fresh confirmation link to ${email.trim()}.`)
    })
  }

  function resendReset() {
    run(() => requestPasswordResetAction({ email }), () => {
      setCooldown(RESEND_COOLDOWN_SECONDS)
      setNotice('We sent another reset link.')
    })
  }

  const fieldsDisabled = pending || !enabled
  const motionProps = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, x: view === 'signup' ? 24 : -24, filter: 'blur(4px)' },
        animate: { opacity: 1, x: 0, filter: 'blur(0px)' },
        exit: { opacity: 0, x: view === 'signup' ? -24 : 24, filter: 'blur(4px)' },
        transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
      }

  const submitButton = (label: string, busyLabel: string) => (
    <button
      type="submit"
      disabled={fieldsDisabled}
      aria-busy={pending}
      className="group relative mt-2 flex h-14 w-full cursor-pointer items-center justify-center gap-3 overflow-hidden rounded-btn bg-navy px-6 text-label font-medium uppercase tracking-[0.2em] text-white shadow-[0_12px_30px_-12px_rgb(19_32_90/0.6)] transition-[background-color,transform,box-shadow] duration-300 hover:bg-navy-deep hover:shadow-[0_16px_36px_-12px_rgb(19_32_90/0.7)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {/* Gold sheen that sweeps across on hover. */}
      <span aria-hidden className="absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-gold-light/25 to-transparent transition-transform duration-1000 ease-luxe group-hover:translate-x-[400%]" />
      {pending ? <Loader2 aria-hidden className="size-4.5 animate-spin motion-reduce:animate-none" /> : null}
      <span>{pending ? busyLabel : label}</span>
      {!pending && <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />}
    </button>
  )

  const isForm = view === 'signin' || view === 'signup' || view === 'forgot'

  const consentBox = (
    <ConsentCheckbox id={`${id}-consent`} checked={consent} disabled={fieldsDisabled} error={errors.consent}
      onCheckedChange={(checked) => { setConsent(checked); setErrors((current) => ({ ...current, consent: undefined })) }}>
      I agree to the <PolicyLinks />, and to my details being used to run my account and deliver my orders.
    </ConsentCheckbox>
  )

  /** Google sign-in needs the same tick; without it, point the customer to the box. */
  function needConsent() {
    setErrors((current) => ({ ...current, consent: CONSENT_REQUIRED }))
    document.getElementById(`${id}-consent`)?.focus()
  }

  return (
    <div className="relative overflow-hidden rounded-card border border-line bg-surface shadow-[0_30px_80px_-30px_rgb(7_13_38/0.35)]">
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-gold via-gold-light to-gold" />
      <div className="p-7 sm:p-10">
        {(view === 'signin' || view === 'signup') && (
          <div role="tablist" aria-label="Sign in or create an account" className="relative mb-9 grid grid-cols-2 rounded-full border border-line bg-ivory p-1.5">
            {tabs.map((tab, index) => {
              const selected = activeTab === tab.mode
              return (
                <button
                  key={tab.mode}
                  ref={(element) => { tabRefs.current[index] = element }}
                  id={`${id}-tab-${tab.mode}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${id}-panel`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => !selected && go(tab.mode)}
                  onKeyDown={(event) => onTabKey(event, index)}
                  className={cn('relative z-10 h-11 cursor-pointer rounded-full text-label font-medium uppercase tracking-[0.16em] transition-colors duration-300', selected ? 'text-white' : 'text-navy/70 hover:text-navy')}
                >
                  {selected && (
                    <motion.span
                      layoutId={`${id}-tab-pill`}
                      transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
                      className="absolute inset-0 -z-10 rounded-full bg-navy shadow-[0_6px_16px_-6px_rgb(19_32_90/0.6)]"
                    />
                  )}
                  {tab.label}
                </button>
              )
            })}
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view}
            {...motionProps}
            id={`${id}-panel`}
            role={view === 'signin' || view === 'signup' ? 'tabpanel' : undefined}
            aria-labelledby={view === 'signin' || view === 'signup' ? `${id}-tab-${view}` : undefined}
          >
            {!isForm && (
              <span aria-hidden className="mb-6 grid size-16 place-items-center rounded-full bg-gold-soft text-gold-ink ring-8 ring-gold-soft/40">
                <MailCheck className="size-7" />
              </span>
            )}
            <h1 ref={headingRef} tabIndex={-1} className="font-display text-4xl leading-tight text-navy outline-none sm:text-[2.6rem]">{heading[view].title}</h1>
            <p className="mt-2 text-base text-muted">{heading[view].text}</p>

            <div className="mt-7 space-y-4">
              {message && (
                <FormAlert>
                  {message}
                  {unconfirmed && (
                    <button type="button" onClick={resend} disabled={pending || cooldown > 0} className="mt-2 block cursor-pointer font-medium text-gold-ink underline underline-offset-4 disabled:cursor-default disabled:no-underline disabled:opacity-60">
                      {cooldown > 0 ? `Send again in ${cooldown}s` : 'Resend confirmation email'}
                    </button>
                  )}
                </FormAlert>
              )}
              {notice && <FormAlert tone="info">{notice}</FormAlert>}
              {!enabled && isForm && <FormAlert tone="info">Account sign-in is temporarily unavailable. You can still shop and check out.</FormAlert>}
            </div>

            {view === 'signin' && (
              <form noValidate onSubmit={signIn} className="mt-5 space-y-5">
                <AuthField id={`${id}-email`} label="Email" icon={Mail} type="email" inputMode="email" autoComplete="email" placeholder="you@example.com"
                  value={email} onValueChange={(value) => { setEmail(value); setErrors((current) => ({ ...current, email: undefined })) }} error={errors.email} disabled={fieldsDisabled} />
                <PasswordField id={`${id}-password`} label="Password" icon={Lock} autoComplete="current-password" placeholder="Your password"
                  value={password} onValueChange={(value) => { setPassword(value); setErrors((current) => ({ ...current, password: undefined })) }} error={errors.password} disabled={fieldsDisabled}
                  aside={<button type="button" onClick={() => go('forgot')} className="cursor-pointer text-sm text-gold-ink underline-offset-4 hover:underline">Forgot password?</button>} />
                {consentBox}
                {submitButton('Sign in', 'Signing in…')}
              </form>
            )}

            {view === 'signup' && (
              <form noValidate onSubmit={signUp} className="mt-5 space-y-5">
                <AuthField id={`${id}-name`} label="Full name" icon={User} autoComplete="name" placeholder="Your name"
                  value={fullName} onValueChange={(value) => { setFullName(value); setErrors((current) => ({ ...current, fullName: undefined })) }} error={errors.fullName} disabled={fieldsDisabled} />
                <AuthField id={`${id}-email`} label="Email" icon={Mail} type="email" inputMode="email" autoComplete="email" placeholder="you@example.com"
                  value={email} onValueChange={(value) => { setEmail(value); setErrors((current) => ({ ...current, email: undefined })) }} error={errors.email} disabled={fieldsDisabled} />
                <PasswordField id={`${id}-password`} label="Password" icon={Lock} autoComplete="new-password" placeholder="Create a password"
                  value={password} onValueChange={(value) => { setPassword(value); setErrors((current) => ({ ...current, password: undefined })) }} error={errors.password} disabled={fieldsDisabled}
                  hint={<StrengthMeter password={password} />} />
                {consentBox}
                {submitButton('Create account', 'Creating account…')}
              </form>
            )}

            {view === 'forgot' && (
              <form noValidate onSubmit={forgot} className="mt-5 space-y-5">
                <AuthField id={`${id}-email`} label="Email" icon={Mail} type="email" inputMode="email" autoComplete="email" placeholder="you@example.com"
                  value={email} onValueChange={(value) => { setEmail(value); setErrors({}) }} error={errors.email} disabled={fieldsDisabled} />
                {submitButton('Send reset link', 'Sending…')}
                <BackLink onClick={() => go('signin')} />
              </form>
            )}

            {(view === 'check-inbox' || view === 'reset-sent') && (
              <div className="mt-6 space-y-5">
                <p className="rounded-btn border border-line bg-ivory px-5 py-4 text-base leading-relaxed text-navy">
                  {view === 'check-inbox'
                    ? <>We sent a confirmation link to <strong className="font-medium break-all">{email.trim()}</strong>. Open it to activate your account. If you already have an account, just sign in.</>
                    : <>If an account exists for <strong className="font-medium break-all">{email.trim()}</strong>, a link to choose a new password is on its way. It expires in one hour.</>}
                </p>
                <p className="text-sm text-muted">Nothing yet? Check your spam folder, or</p>
                <button
                  type="button"
                  onClick={view === 'check-inbox' ? resend : resendReset}
                  disabled={pending || cooldown > 0}
                  className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-btn border border-navy text-label font-medium uppercase tracking-[0.18em] text-navy transition-colors hover:bg-navy hover:text-white disabled:cursor-default disabled:border-line disabled:text-muted disabled:hover:bg-transparent"
                >
                  {pending && <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />}
                  {cooldown > 0 ? `Send again in ${cooldown}s` : 'Send the email again'}
                </button>
                <BackLink onClick={() => go('signin')} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {(view === 'signin' || view === 'signup') && googleEnabled && (
          <>
            <div className="my-7 flex items-center gap-4 text-micro uppercase tracking-[0.24em] text-muted">
              <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
            </div>
            <GoogleSignIn enabled={enabled} returnTo={returnTo} consent={consent} onNeedConsent={needConsent} />
          </>
        )}
      </div>

      <div className="flex items-center justify-center gap-2 border-t border-line bg-ivory/60 px-6 py-4 text-xs text-muted">
        <Lock aria-hidden className="size-3.5 text-gold-ink" />
        Your password is encrypted and never shared.
      </div>
    </div>
  )
}

function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="mx-auto flex min-h-11 cursor-pointer items-center gap-2 text-sm text-gold-ink underline-offset-4 hover:underline">
      <ArrowLeft aria-hidden className="size-4" /> Back to sign in
    </button>
  )
}
