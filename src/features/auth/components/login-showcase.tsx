'use client'

import { motion, useReducedMotion, type Variants } from 'framer-motion'
import { ArrowUpRight, PackageCheck, ShieldCheck, Truck } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { Ornament } from '@/components/ui/ornament'
import { ProductVisual } from '@/features/catalog/components/product-visual'
import type { CatalogImage } from '@/features/catalog/model'
import { formatINR } from '@/lib/utils/format'

export interface ShowcaseProduct {
  slug: string
  name: string
  image?: CatalogImage
  price: number | null
}

const perks = [
  { icon: PackageCheck, title: 'Track every order', text: 'All your orders and receipts in one place.' },
  { icon: Truck, title: 'Pan-India delivery', text: 'Check your pincode on any product.' },
  { icon: ShieldCheck, title: 'Secure checkout', text: 'UPI, cards and net banking via Razorpay.' },
]

const ease = [0.22, 1, 0.36, 1] as const
const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } } }
const item: Variants = { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease } } }

/** The marketing side of the sign-in page: brand welcome, new launches and perks. */
export function LoginShowcase({ products, backdrop }: { products: ShowcaseProduct[]; backdrop: { src: string; alt: string } }) {
  const reduceMotion = useReducedMotion() ?? false
  const animate = reduceMotion ? {} : { variants: container, initial: 'hidden', animate: 'show' }
  const child = reduceMotion ? {} : { variants: item }

  return (
    <section aria-labelledby="showcase-title" className="relative isolate overflow-hidden rounded-card bg-navy-ink text-white shadow-[0_30px_80px_-30px_rgb(7_13_38/0.55)]">
      {/* Slow-drifting photo behind a deep navy wash. */}
      <motion.div
        aria-hidden
        className="absolute inset-0 -z-20"
        initial={reduceMotion ? false : { scale: 1.12 }}
        animate={{ scale: 1 }}
        transition={{ duration: 2.4, ease }}
      >
        <Image src={backdrop.src} alt="" fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover opacity-55" />
      </motion.div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-br from-navy-ink via-navy-ink/80 to-navy-deep/55" />
      <div aria-hidden className="absolute -right-32 -top-32 -z-10 size-96 rounded-full bg-gold/15 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute inset-4 border border-gold-light/20 sm:inset-5" />

      <motion.div {...animate} className="relative flex h-full flex-col p-8 sm:p-12">
        <motion.p {...child} className="text-eyebrow font-medium uppercase tracking-[0.32em] text-gold-light">The Kohlu family</motion.p>
        <motion.h2 {...child} id="showcase-title" className="mt-5 font-display text-5xl font-light leading-[1.02] sm:text-6xl">
          Your account.<br /><em className="text-gold-light">Your everyday.</em>
        </motion.h2>
        <motion.p {...child} className="mt-5 max-w-md text-base font-light leading-relaxed text-white/75">
          A little closer to the traditions you love: honest, kohlu-pressed oils and ghee, delivered to your door.
        </motion.p>

        {/* Newly launched */}
        {products.length > 0 && (
          <motion.div {...child} className="mt-9">
            <div className="flex items-center justify-between gap-4">
              <p className="flex items-center gap-2 text-eyebrow font-medium uppercase tracking-[0.28em] text-gold-light">
                <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-gold-light opacity-60 motion-reduce:animate-none" /><span className="relative inline-flex size-2 rounded-full bg-gold-light" /></span>
                Newly launched
              </p>
              <Link href="/collections/all" className="inline-flex min-h-11 items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-white/60 transition-colors hover:text-gold-light">
                Shop all<ArrowUpRight aria-hidden className="size-3" />
              </Link>
            </div>
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {products.map((product) => (
                <li key={product.slug}>
                  <Link href={`/products/${product.slug}`} className="group block">
                    <span className="relative block aspect-square overflow-hidden rounded-card bg-parchment ring-1 ring-white/10">
                      <ProductVisual product={{ image: product.image }} sizes="(min-width: 1024px) 12vw, 30vw" className="object-cover transition-transform duration-1000 ease-luxe group-hover:scale-110" />
                      <span className="absolute left-2 top-2 rounded-full bg-navy-ink/80 px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-[0.16em] text-gold-light backdrop-blur-sm">New</span>
                    </span>
                    <span className="mt-2.5 block truncate font-display text-lg leading-tight text-white transition-colors group-hover:text-gold-light">{product.name}</span>
                    {product.price !== null && <span className="block text-xs text-white/60">from {formatINR(product.price)}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>
        )}

        {/* Member perks */}
        <motion.ul {...child} className="mt-9 grid gap-5 border-t border-white/10 pt-8 sm:grid-cols-3 lg:mt-10">
          {perks.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3 sm:flex-col sm:gap-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full border border-gold-light/30 text-gold-light"><Icon aria-hidden className="size-4.5" /></span>
              <span>
                <span className="block text-sm font-medium text-white">{title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-white/60">{text}</span>
              </span>
            </li>
          ))}
        </motion.ul>
        <Ornament tone="light" className="mt-8 hidden lg:flex" />
      </motion.div>
    </section>
  )
}
