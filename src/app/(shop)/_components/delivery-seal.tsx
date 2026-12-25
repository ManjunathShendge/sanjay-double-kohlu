import Image from 'next/image'

import { Seal } from './seal'

/**
 * The free-delivery seal for phones and tablets. On desktop it already sits in
 * the hero beside the copy, so this band is hidden from lg up.
 */
export function DeliverySeal() {
  return (
    <section aria-label="Free home delivery in Delhi NCR" className="grain relative isolate overflow-hidden bg-navy-ink py-14 text-white sm:py-18 lg:hidden">
      <div aria-hidden className="absolute inset-0 -z-10">
        <Image src="/images/mustard-field.jpg" alt="" fill sizes="100vw" className="object-cover opacity-45" />
        <div className="absolute inset-0 bg-linear-to-b from-navy-ink/70 via-navy-ink/40 to-navy-ink/80" />
      </div>
      <div className="flex flex-col items-center px-5 text-center">
        <div className="rounded-full bg-navy-ink/55 backdrop-blur-sm">
          <Seal text="FREE HOME DELIVERY IN DELHI NCR • " fit className="size-60 sm:size-64" />
        </div>
        <p className="mt-7 font-display text-3xl leading-tight">Delivered free, <em className="text-gold-light">to your door.</em></p>
        <p className="mt-2 text-sm text-white/75">Free home delivery across Delhi NCR.</p>
      </div>
    </section>
  )
}
