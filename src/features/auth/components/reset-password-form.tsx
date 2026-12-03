'use client'

import { ArrowRight, Loader2, Lock } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition, type FormEvent } from 'react'

import { updatePasswordAction } from '../actions'
import { validateNewPassword, type AuthFieldErrors } from '../model'
import { FormAlert, PasswordField, StrengthMeter } from './auth-fields'

export function ResetPasswordForm() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<AuthFieldErrors>({})
  const [message, setMessage] = useState('')
  const [pending, startTransition] = useTransition()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { errors: next } = validateNewPassword({ password, confirmPassword })
    setErrors(next)
    setMessage('')
    if (Object.keys(next).length) return
    startTransition(async () => {
      try {
        const result = await updatePasswordAction({ password, confirmPassword })
        if (!result.ok) {
          setErrors(result.errors ?? {})
          if (!result.errors) setMessage(result.message)
          return
        }
        router.replace(result.redirectTo ?? '/account')
        router.refresh()
      } catch {
        setMessage('Could not connect. Please check your connection and try again.')
      }
    })
  }

  return (
    <form noValidate onSubmit={submit} className="mt-7 space-y-5">
      {message && <FormAlert>{message}</FormAlert>}
      <PasswordField id="new-password" label="New password" icon={Lock} autoComplete="new-password" placeholder="Create a password"
        value={password} onValueChange={(value) => { setPassword(value); setErrors((current) => ({ ...current, password: undefined })) }}
        error={errors.password} disabled={pending} hint={<StrengthMeter password={password} />} />
      <PasswordField id="confirm-password" label="Confirm new password" icon={Lock} autoComplete="new-password" placeholder="Type it again"
        value={confirmPassword} onValueChange={(value) => { setConfirmPassword(value); setErrors((current) => ({ ...current, confirmPassword: undefined })) }}
        error={errors.confirmPassword} disabled={pending} />
      <button type="submit" disabled={pending} aria-busy={pending}
        className="flex h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-btn bg-navy px-6 text-label font-medium uppercase tracking-[0.2em] text-white transition-colors hover:bg-navy-deep disabled:cursor-not-allowed disabled:opacity-60">
        {pending ? <Loader2 aria-hidden className="size-4.5 animate-spin motion-reduce:animate-none" /> : null}
        {pending ? 'Saving…' : 'Save new password'}
        {!pending && <ArrowRight aria-hidden className="size-4" />}
      </button>
    </form>
  )
}
