'use client'

import { motion } from 'framer-motion'
import { BadgeCheck, Droplet, FileBadge, LockKeyhole, Sprout } from 'lucide-react'
import Image from 'next/image'

import { Container } from '@/components/ui/container'
import { Reveal, RevealGroup, RevealItem } from '@/components/ui/reveal'

import logoMark from '../../../../public/brand/logo-sm.webp'

// Promises the store already makes elsewhere; add a new one only once it is true.
const promises = [
  { icon: Droplet, title: 'Never refined', text: 'Not refined, bleached or deodorised: bottled as it is pressed.' },
  { icon: BadgeCheck, title: 'Checked every batch', text: 'Each batch is checked for purity and taste before it is sealed.' },
  { icon: Sprout, title: 'Seeds from farmers', text: 'Bought from growers each season and pressed while fresh.' },
  { icon: LockKeyhole, title: 'Secure checkout', text: 'Payments are encrypted and handled by Razorpay.' },
]

const SEAL_TEXT = 'PURE KACHI GHANI • DOUBLE KOHLU • PRESSED IN DELHI • '

/** Quality promises and the FSSAI licence (once it is entered in Studio). */
export function Quality({ fssaiLicence }: { fssaiLicence: string | null }) {
  return (
    <section aria-labelledby="quality-title" className="grain relative isolate my-10 overflow-hidden bg-navy-ink py-24 text-white md:my-17.5 md:py-32">
      <span aria-hidden className="pointer-events-none absolute -left-40 top-1/2 -z-10 size-120 -translate-y-1/2 rounded-full bg-gold/10 blur-3xl" />
      <Container className="grid items-center gap-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <Reveal className="flex flex-col items-center text-center lg:items-start lg:text-left">
          {/* A slowly turning seal around the logo. */}
          <div className="relative size-56 md:size-64">
            <motion.svg
              aria-hidden
              viewBox="0 0 200 200"
              className="absolute inset-0 size-full"
              animate={{ rotate: 360 }}
              transition={{ duration: 40, ease: 'linear', repeat: Infinity }}
            >
              <defs>
                <path id="seal-circle" d="M100,100 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0" />
              </defs>
              <text className="fill-gold-light text-[11.5px] font-medium tracking-[0.32em]">
                <textPath href="#seal-circle">{SEAL_TEXT}</textPath>
              </text>
            </motion.svg>
            <span aria-hidden className="absolute inset-[18%] rounded-full border border-gold/40" />
            <span className="absolute inset-[22%] grid place-items-center rounded-full bg-navy shadow-lift ring-1 ring-gold/30">
              <Image src={logoMark} alt="" className="h-[58%] w-auto" sizes="96px" />
            </span>
          </div>
          <p className="mt-10 flex items-center gap-3 text-label font-medium uppercase tracking-[0.32em] text-gold-light">
            <span aria-hidden className="h-px w-8 bg-gold-light/70" /> Our quality promise
          </p>
          <h2 id="quality-title" className="mt-4 font-display text-5xl font-light leading-[1.05] md:text-6xl">
            Honest oil, <em className="text-gold-light">every bottle.</em>
          </h2>
        </Reveal>

        <div>
          <RevealGroup as="ul" className="grid gap-4 sm:grid-cols-2">
            {promises.map(({ icon: Icon, title, text }) => (
              <RevealItem as="li" key={title}>
                <div className="group relative h-full overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-sm transition-[border-color,background-color,transform] duration-700 ease-luxe hover:-translate-y-1 hover:border-gold/50 hover:bg-white/[0.07]">
                  {/* A soft sheen that sweeps across the card on hover. */}
                  <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-white/10 to-transparent opacity-0 transition-[left,opacity] duration-1000 ease-luxe group-hover:left-[120%] group-hover:opacity-100" />
                  <span className="grid size-11 place-items-center rounded-full bg-gold/15 text-gold-light ring-1 ring-gold/30 transition-transform duration-700 ease-luxe group-hover:-translate-y-0.5 group-hover:scale-110">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <h3 className="mt-5 font-display text-2xl">{title}</h3>
                  <p className="mt-2 text-sm font-light leading-relaxed text-white/70">{text}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>

          {fssaiLicence && (
            <Reveal delay={0.2}>
              <div className="mt-4 flex items-center gap-5 rounded-xl border border-gold/40 bg-gold/10 px-6 py-5">
                <FileBadge aria-hidden className="size-8 shrink-0 text-gold-light" />
                <div>
                  <p className="text-micro font-medium uppercase tracking-[0.24em] text-gold-light">FSSAI licensed</p>
                  <p className="mt-1 font-mono text-lg tracking-wider">Lic. No. {fssaiLicence}</p>
                </div>
              </div>
            </Reveal>
          )}
        </div>
      </Container>
    </section>
  )
}
