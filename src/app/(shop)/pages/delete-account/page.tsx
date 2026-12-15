import type { Metadata } from 'next'
import { Mail, ShieldCheck, Smartphone, Trash2 } from 'lucide-react'

import { Container } from '@/components/ui/container'
import { PageIntro } from '@/features/content/components/page-intro'
import { getStorefrontSettings } from '@/features/content/server/queries'

// Google Play requires a public web page where customers can request account deletion.
export const metadata: Metadata = {
  title: 'Delete your account',
  description: 'How to delete your Sanjay Kohlu Wale India Private Limited account and data from the app or by email.',
  alternates: { canonical: '/pages/delete-account' },
}

const removed = ['Your login (email, password or Google sign-in)', 'Saved delivery addresses', 'Your wishlist', 'Product reviews you wrote', 'Marketing preferences']
const kept = 'Records of orders you placed are kept where the law requires them for delivery, tax and accounting. They are no longer linked to your account.'

export default async function Page() {
  const { supportEmail } = await getStorefrontSettings()
  const mail = supportEmail && `mailto:${supportEmail}?subject=${encodeURIComponent('Account deletion request')}&body=${encodeURIComponent('Please delete my Sanjay Kohlu Wale India Private Limited account.\n\nEmail address on the account: ')}`
  return <>
    <PageIntro title="Delete your account" eyebrow="Your data, your choice" description="You can delete your account and the personal data linked to it at any time. Here is how, and what happens next." />
    <Container className="grid items-start gap-10 py-16 md:py-24 lg:grid-cols-2 lg:gap-16">
      <div className="space-y-5">
        <article className="rounded-card border border-line bg-surface p-6 sm:p-8">
          <span className="grid size-12 place-items-center rounded-full bg-gold-soft text-gold-ink"><Smartphone aria-hidden className="size-5" strokeWidth={1.5} /></span>
          <h2 className="mt-5 font-display text-3xl text-navy">In the app</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted">
            <li>Open the Sanjay Kohlu Wale India Private Limited app and sign in.</li>
            <li>Go to <strong className="font-medium text-navy">Account → Account settings</strong>.</li>
            <li>Under <strong className="font-medium text-navy">Delete account</strong>, type DELETE and confirm.</li>
          </ol>
          <p className="mt-4 text-sm text-muted">Your account is deleted immediately.</p>
        </article>
        <article className="rounded-card border border-line bg-surface p-6 sm:p-8">
          <span className="grid size-12 place-items-center rounded-full bg-gold-soft text-gold-ink"><Mail aria-hidden className="size-5" strokeWidth={1.5} /></span>
          <h2 className="mt-5 font-display text-3xl text-navy">By email</h2>
          <p className="mt-4 text-sm leading-relaxed text-muted">No access to the app? Email us from the address on your account and ask us to delete it. We confirm by email once it is done.</p>
          {mail && <a href={mail} className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-btn bg-navy px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-navy-deep">
            <Mail aria-hidden className="size-4" />Email {supportEmail}</a>}
        </article>
      </div>
      <div className="rounded-card border border-navy bg-navy p-6 text-white sm:p-8">
        <span className="grid size-12 place-items-center rounded-full border border-gold/40 text-gold-light"><Trash2 aria-hidden className="size-5" strokeWidth={1.5} /></span>
        <h2 className="mt-5 font-display text-3xl">What is deleted</h2>
        <ul className="mt-4 space-y-2 text-sm text-white/80">{removed.map(item => <li key={item} className="flex gap-3"><span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-gold-light" />{item}</li>)}</ul>
        <div className="mt-8 flex gap-3 border-t border-white/15 pt-6">
          <ShieldCheck aria-hidden className="size-5 shrink-0 text-gold-light" strokeWidth={1.5} />
          <p className="text-sm leading-relaxed text-white/80"><span className="font-medium text-white">What is kept: </span>{kept}</p>
        </div>
      </div>
    </Container>
  </>
}
