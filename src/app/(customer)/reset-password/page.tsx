import type { Metadata } from 'next'
import { KeyRound } from 'lucide-react'
import Link from 'next/link'
import { Suspense } from 'react'

import { Container } from '@/components/ui/container'
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form'
import { getCurrentCustomer } from '@/features/auth/server/session'

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false, follow: false } }

export default function ResetPasswordPage() {
  return (
    <Container className="py-14 sm:py-24">
      <div className="relative mx-auto max-w-lg overflow-hidden rounded-card border border-line bg-surface p-7 shadow-[0_30px_80px_-30px_rgb(7_13_38/0.35)] sm:p-10">
        <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-gold via-gold-light to-gold" />
        <span aria-hidden className="mb-6 grid size-16 place-items-center rounded-full bg-gold-soft text-gold-ink ring-8 ring-gold-soft/40"><KeyRound className="size-7" /></span>
        <Suspense fallback={<p role="status" className="text-muted">Checking your reset link…</p>}>
          <ResetContent />
        </Suspense>
      </div>
    </Container>
  )
}

/** The reset link signs the customer in for this one step; without that session the link has expired. */
async function ResetContent() {
  const customer = await getCurrentCustomer()
  if (!customer) {
    return (
      <>
        <h1 className="font-display text-4xl text-navy">This link has expired</h1>
        <p className="mt-3 text-base leading-relaxed text-muted">Reset links work once and last an hour. Request a fresh one from the sign-in page.</p>
        <Link href="/login" className="mt-7 inline-flex h-13 items-center rounded-btn bg-navy px-7 text-label font-medium uppercase tracking-[0.2em] text-white">Back to sign in</Link>
      </>
    )
  }
  return (
    <>
      <h1 className="font-display text-4xl text-navy">Choose a new password</h1>
      <p className="mt-3 text-base leading-relaxed text-muted">For <span className="break-all text-navy">{customer.email}</span>. You will stay signed in afterwards.</p>
      <ResetPasswordForm />
    </>
  )
}
