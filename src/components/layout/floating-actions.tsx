'use client'

import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from 'framer-motion'
import { ArrowUp } from 'lucide-react'
import { useState } from 'react'

/**
 * Bottom-right shortcuts on every storefront page: a WhatsApp chat button, and a
 * back-to-top button that appears once the visitor has scrolled down. The ring
 * around the arrow fills as the page scrolls.
 */
export function FloatingActions({ whatsappNumber }: { whatsappNumber: string | null }) {
  const [showTop, setShowTop] = useState(false)
  const { scrollY, scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30 })

  useMotionValueEvent(scrollY, 'change', (y) => setShowTop(y > 600))

  const digits = whatsappNumber?.replace(/\D/g, '')
  const whatsappHref = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent('Hello! I have a question about your oils.')}`
    : null

  return (
    <div className="pointer-events-none fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-40 flex flex-col items-center gap-3 sm:right-6">
      <AnimatePresence>
        {showTop ? (
          <motion.button
            key="to-top"
            type="button"
            aria-label="Back to top"
            onClick={() => window.scrollTo({ top: 0 })}
            initial={{ opacity: 0, y: 12, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.92 }}
            className="group pointer-events-auto relative grid size-12 place-items-center rounded-full bg-surface text-navy shadow-lift ring-1 ring-line transition-colors hover:bg-navy hover:text-white"
          >
            <svg aria-hidden viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90">
              <circle cx="24" cy="24" r="22" fill="none" strokeWidth="2" className="stroke-line/60" />
              <motion.circle
                cx="24"
                cy="24"
                r="22"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                className="stroke-gold"
                style={{ pathLength: progress }}
              />
            </svg>
            <ArrowUp aria-hidden className="relative size-4.5 transition-transform duration-300 ease-luxe group-hover:-translate-y-0.5" />
          </motion.button>
        ) : null}
      </AnimatePresence>

      {whatsappHref && (
        <motion.a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6, type: 'spring', stiffness: 380, damping: 22 }}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          className="group pointer-events-auto relative grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_14px_30px_-10px_rgb(18_140_70/0.6)]"
        >
          <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-[#25D366]/40 [animation-duration:2.4s] motion-reduce:hidden" />
          <WhatsAppGlyph className="relative size-7" />
          <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-full bg-navy px-3.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lift transition-all duration-300 ease-luxe group-hover:-translate-x-1 group-hover:opacity-100 sm:block">
            Chat with us
          </span>
        </motion.a>
      )}
    </div>
  )
}

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.43 9.43 0 0 1-1.44-5.02c0-5.2 4.24-9.43 9.44-9.43a9.38 9.38 0 0 1 6.67 2.77 9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.23 9.43-9.44 9.43m8.03-17.47A11.28 11.28 0 0 0 12.05.7C5.8.7.7 5.79.7 12.05c0 2 .52 3.95 1.52 5.67L.6 23.6l6.01-1.58a11.3 11.3 0 0 0 5.43 1.38h.01c6.26 0 11.35-5.09 11.35-11.35 0-3.03-1.18-5.88-3.32-8.02" />
    </svg>
  )
}
