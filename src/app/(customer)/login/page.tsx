import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { Container } from '@/components/ui/container'
import { Ornament } from '@/components/ui/ornament'
import { GoogleSignIn } from '@/features/auth/components/google-sign-in'
import { getCurrentCustomer } from '@/features/auth/server/session'
import { loginErrorMessage, safeReturnTo } from '@/features/auth/model'
import { isCustomerAuthConfigured } from '@/lib/auth/server'

export const metadata: Metadata = { title: 'Your account', robots: { index: false, follow: false } }
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default function LoginPage(props: Props) {
  return <Container className="py-14 sm:py-24"><div className="mx-auto grid max-w-4xl overflow-hidden rounded-card border border-line bg-surface md:grid-cols-2">
    <section className="flex flex-col justify-between bg-navy-ink px-8 py-12 text-white sm:p-12">
      <div><p className="text-xs uppercase tracking-[0.24em] text-gold-light">A familiar welcome</p><h1 className="mt-6 font-display text-5xl leading-tight">Your account.<br /><em className="text-gold-light">Your everyday.</em></h1><p className="mt-6 max-w-sm text-sm leading-relaxed text-white/80">A little closer to the traditions you love.</p></div>
      <Ornament className="mt-10" />
    </section>
    <section className="flex flex-col justify-center p-8 sm:p-12" aria-label="Sign in">
      <h2 className="font-display text-3xl text-navy">Welcome to the family</h2>
      <p className="mb-8 mt-4 text-sm leading-relaxed text-muted">Sign in with Google. If this is your first visit, we’ll create your store account automatically.</p>
      <Suspense fallback={<p role="status" className="py-5 text-sm text-muted">Preparing sign-in…</p>}><LoginContent {...props} /></Suspense>
      <p className="mt-6 text-xs leading-relaxed text-muted">Google handles your password. We receive your name, email address and profile picture.</p>
      <Link href="/collections/all" className="mt-6 inline-flex min-h-11 items-center text-sm text-gold-ink underline underline-offset-4">Continue shopping</Link>
    </section>
  </div></Container>
}

async function LoginContent({ searchParams }: Props) {
  const params = await searchParams
  const returnTo = safeReturnTo(params.returnTo)
  const customer = await getCurrentCustomer()
  if (customer) redirect(returnTo)
  const error = loginErrorMessage(params.error)
  return <>{error && <p role="alert" className="mb-5 text-sm leading-relaxed text-crimson">{error}</p>}<GoogleSignIn enabled={isCustomerAuthConfigured()} returnTo={returnTo} /></>
}
