'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Loader2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useActionState } from 'react'

import { buttonClasses } from '@/components/ui/button'
import { Container } from '@/components/ui/container'
import { Ornament } from '@/components/ui/ornament'
import { Reveal } from '@/components/ui/reveal'
import { subscribeToNewsletter, type SubscribeState } from '@/features/notifications/actions'

import { photos } from '../_data/home'

const initialState: SubscribeState = { status: 'idle', message: '' }

export function Newsletter() {
  const [state, formAction, pending] = useActionState(subscribeToNewsletter, initialState)

  return (
    <section aria-labelledby="newsletter-title" className="grain relative isolate mt-10 overflow-hidden bg-navy-ink text-white md:mt-17.5">
      <Image src={photos.diya.src} alt="" fill sizes="100vw" className="-z-20 object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-navy-ink/80" />
      <Container className="relative py-24 md:py-36">
        <Reveal className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.32em] text-gold-light">Kitchen Notes</p>
          <h2 id="newsletter-title" className="mt-5 font-display text-5xl font-light leading-[1.05] md:text-7xl">
            Get <em className="text-foil">10% off</em> your first order
          </h2>
          <Ornament tone="light" className="mt-7" />
          <p className="mx-auto mt-6 max-w-md font-light text-white/70">
            Recipes, cooking tips and early access to festive offers on oils and ghee.
          </p>

          <AnimatePresence mode="wait" initial={false}>
            {state.status === 'success' ? (
              <motion.p
                key="success"
                role="status"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mx-auto mt-10 flex max-w-lg items-center justify-center gap-2 border border-gold/50 px-5 py-4 font-light text-gold-light"
              >
                <CheckCircle2 aria-hidden className="size-5 shrink-0" />
                {state.message}
              </motion.p>
            ) : (
              <motion.form key="form" action={formAction} exit={{ opacity: 0, y: -10 }} className="mx-auto mt-10 w-full max-w-lg" noValidate>
                <div className="flex flex-col gap-3 sm:flex-row sm:gap-0">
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
                    className="h-14 w-full rounded-btn border border-white/30 bg-white/5 px-5 font-light text-white backdrop-blur placeholder:text-white/50 focus:border-gold focus:outline-none sm:flex-1 sm:border-r-0"
                  />
                  <button type="submit" disabled={pending} className={buttonClasses('gold', 'lg')}>
                    {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : null}
                    Subscribe
                  </button>
                </div>
                {state.status === 'error' ? (
                  <p id="newsletter-error" role="alert" className="mt-3 text-sm font-medium text-gold-light">
                    {state.message}
                  </p>
                ) : null}
              </motion.form>
            )}
          </AnimatePresence>

          <p id="newsletter-note" className="mt-5 text-xs font-light text-white/55">
            One or two emails a month. Unsubscribe anytime. See our{' '}
            <Link href="/policies/privacy-policy" className="underline underline-offset-2 hover:text-gold-light">
              Privacy Policy
            </Link>
            .
          </p>
        </Reveal>
      </Container>
    </section>
  )
}
