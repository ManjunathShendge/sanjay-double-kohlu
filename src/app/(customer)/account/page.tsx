import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Container } from '@/components/ui/container'
import { ButtonLink } from '@/components/ui/button'
import { SignOut } from '@/features/auth/components/sign-out'
import { requireCustomer } from '@/features/auth/server/session'

export const metadata: Metadata = { title: 'My account', robots: { index: false, follow: false } }

export default function AccountPage() {
  return <Container className="py-14 sm:py-20"><Suspense fallback={<p role="status" className="py-12 text-center text-muted">Loading your account…</p>}><CustomerAccount /></Suspense></Container>
}

async function CustomerAccount() {
  const customer = await requireCustomer()
  return <div className="mx-auto max-w-3xl">
    <p className="text-xs uppercase tracking-[0.25em] text-gold-ink">My account</p>
    <h1 className="mt-4 break-words font-display text-4xl text-navy sm:text-5xl">Welcome, <em>{customer.name}.</em></h1>
    <p className="mt-5 text-sm leading-relaxed text-muted">Your place at Sanjay Double Kohlu.</p>
    <section className="mt-10 rounded-card border border-line bg-surface p-6 sm:p-9" aria-labelledby="profile-heading">
      <h2 id="profile-heading" className="font-display text-3xl text-navy">Your profile</h2>
      <dl className="mt-6 divide-y divide-line text-sm">
        <div className="grid gap-2 py-4 sm:grid-cols-[10rem_1fr]"><dt className="text-muted">Name</dt><dd className="break-words text-navy">{customer.name}</dd></div>
        <div className="grid gap-2 py-4 sm:grid-cols-[10rem_1fr]"><dt className="text-muted">Email</dt><dd className="break-all text-navy">{customer.email}</dd></div>
        <div className="grid gap-2 py-4 sm:grid-cols-[10rem_1fr]"><dt className="text-muted">Sign-in method</dt><dd className="text-navy">Google</dd></div>
      </dl>
    </section>
    <div className="mt-8 flex flex-wrap items-start justify-between gap-5"><ButtonLink href="/collections/all" variant="navy">Explore the collection</ButtonLink><SignOut /></div>
  </div>
}
