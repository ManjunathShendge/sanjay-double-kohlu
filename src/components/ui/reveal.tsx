'use client'

import { motion, type Variants } from 'framer-motion'

// Shared scroll-reveal motion. Elements rise and fade in once as they enter the viewport,
// slowly enough to feel unhurried. MotionProvider turns the movement off for visitors
// who prefer reduced motion.

export const luxeEase = [0.22, 1, 0.36, 1] as const
const viewport = { once: true, margin: '0px 0px -80px 0px' } as const

export function Reveal({
  children,
  className,
  delay = 0,
  y = 36,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
  y?: number
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={viewport}
      transition={{ duration: 1, ease: luxeEase, delay }}
    >
      {children}
    </motion.div>
  )
}

const groupVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.9, ease: luxeEase } },
}

/** Staggers the reveal of its RevealItem children. */
export function RevealGroup({
  children,
  className,
  as = 'div',
}: {
  children: React.ReactNode
  className?: string
  as?: 'div' | 'ul'
}) {
  const Component = as === 'ul' ? motion.ul : motion.div
  return (
    <Component
      className={className}
      variants={groupVariants}
      initial="hidden"
      whileInView="visible"
      viewport={viewport}
    >
      {children}
    </Component>
  )
}

export function RevealItem({
  children,
  className,
  as = 'div',
}: {
  children: React.ReactNode
  className?: string
  as?: 'div' | 'li'
}) {
  const Component = as === 'li' ? motion.li : motion.div
  return (
    <Component className={className} variants={itemVariants}>
      {children}
    </Component>
  )
}
