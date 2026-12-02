'use client'

import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import Image, { type StaticImageData } from 'next/image'
import { useRef } from 'react'

import { cn } from '@/lib/utils/format'

import { luxeEase } from './reveal'

/**
 * Editorial photograph that unveils itself as it scrolls into view: a curtain
 * lifts (clip-path) while the image settles from a slight zoom. With `parallax`
 * the photo also drifts against the scroll inside its frame.
 *
 * The frame sizes itself from `className` (give it an aspect ratio or height).
 */
export function LuxeImage({
  src,
  alt,
  sizes,
  className,
  imageClassName,
  parallax = false,
  reveal = true,
  preload = false,
  children,
}: {
  src: string | StaticImageData
  alt: string
  sizes: string
  className?: string
  imageClassName?: string
  parallax?: boolean
  reveal?: boolean
  preload?: boolean
  /** Overlays, such as gradients or captions, layered above the photo. */
  children?: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion() ?? false
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-7%', '7%'])

  const curtain = reveal && !reduce

  return (
    <motion.div
      ref={ref}
      className={cn('relative overflow-hidden', className)}
      initial={curtain ? { clipPath: 'inset(100% 0% 0% 0%)' } : false}
      whileInView={curtain ? { clipPath: 'inset(0% 0% 0% 0%)' } : undefined}
      viewport={{ once: true, margin: '0px 0px -60px 0px' }}
      transition={{ duration: 1.4, ease: luxeEase }}
    >
      <motion.div
        className={cn('absolute inset-x-0', parallax && !reduce ? 'inset-y-[-8%]' : 'inset-y-0')}
        style={parallax && !reduce ? { y } : undefined}
      >
        <motion.div
          className="relative h-full w-full"
          initial={curtain ? { scale: 1.18 } : false}
          whileInView={curtain ? { scale: 1 } : undefined}
          viewport={{ once: true, margin: '0px 0px -60px 0px' }}
          transition={{ duration: 1.8, ease: luxeEase }}
        >
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            preload={preload}
            className={cn('object-cover', imageClassName)}
          />
        </motion.div>
      </motion.div>
      {children}
    </motion.div>
  )
}
