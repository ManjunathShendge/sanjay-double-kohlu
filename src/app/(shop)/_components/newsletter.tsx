'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useActionState } from 'react'

import { buttonClasses } from '@/components/ui/button'
import { Container } from '@/components/ui/container'
import { Honeycomb } from '@/components/ui/patterns'
import { Reveal } from '@/components/ui/reveal'
import { subscribeToNewsletter, type SubscribeState } from '@/features/notifications/actions'

const initialState: SubscribeState = { status: 'idle', message: '' }

export function Newsletter() {
  const [state, formAction, pending] = useActionState(subscribeToNewsletter, initialState)

  return (
    <section aria-labelledby="newsletter-title" className="relative mt-6 overflow-hidden bg-honey-soft md:mt-10">
      <Honeycomb className="opacity-60 mask-[radial-gradient(ellipse_at_center,transparent_30%,black_80%)]" />
      <Container className="relative py-14 md:py-20">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-honey-ink">Kitchen Notes</p>
          <h2 id="newsletter-title" className="mt-3 font-display text-3xl font-medium leading-tight text-forest md:text-5xl">
            Get 10% off your first order
          </h2>
          <p className="mx-auto mt-4 max-w-md text-muted">
            Recipes, cooking tips and early access to festive offers on oils and ghee.
          </p>

          <AnimatePresence mode="wait" initial={false}>
            {state.status === 'success' ? (
              <motion.p
                key="success"
                role="status"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mx-auto mt-8 flex max-w-lg items-center justify-center gap-2 rounded-btn bg-surface px-5 py-4 font-medium text-forest shadow-card"
              >
                <CheckCircle2 aria-hidden className="size-5 shrink-0" />
                {state.message}
              </motion.p>
            ) : (
              <motion.form key="form" action={formAction} exit={{ opacity: 0, y: -10 }} className="mx-auto mt-8 max-w-lg" noValidate>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label htmlFor="newsletter-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="newsletter-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Your email address"
                    aria-invalid={state.status === 'error'}
                    aria-describedby={state.status === 'error' ? 'newsletter-error' : 'newsletter-note'}
                    className="h-12 w-full rounded-btn sm:flex-1 border border-line bg-surface px-4 text-charcoal placeholder:text-muted focus:border-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/30"
                  />
                  <button type="submit" disabled={pending} className={buttonClasses('primary', 'md', 'h-12 px-7')}>
                    {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : null}
                    Subscribe
                  </button>
                </div>
                {state.status === 'error' ? (
                  <p id="newsletter-error" role="alert" className="mt-3 text-sm font-medium text-terracotta-ink">
                    {state.message}
                  </p>
                ) : null}
              </motion.form>
            )}
          </AnimatePresence>

          <p id="newsletter-note" className="mt-4 text-xs text-muted">
            One or two emails a month. Unsubscribe anytime. See our{' '}
            <Link href="/policies/privacy-policy" className="underline underline-offset-2 hover:text-forest">
              Privacy Policy
            </Link>
            .
          </p>
        </Reveal>
      </Container>
    </section>
  )
}
