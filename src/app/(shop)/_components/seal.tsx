'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import { useId } from 'react'

import { cn } from '@/lib/utils/format'

import logoMark from '../../../../public/brand/logo-sm.webp'

/** Length of the circle the text runs along (radius 82). */
const CIRCUMFERENCE = 2 * Math.PI * 82

/**
 * The logo inside a slowly turning ring of text. With `fit`, the text is spaced
 * to fill the ring exactly, so its start and end meet without a gap.
 */
export function Seal({ text, fit = false, className, textClassName }: { text: string; fit?: boolean; className?: string; textClassName?: string }) {
  const pathId = useId()
  return (
    // cn only joins classes, so the default size applies only when the caller sets none.
    <div className={cn('relative', className ?? 'size-56 md:size-64')}>
      <motion.svg
        aria-hidden
        viewBox="0 0 200 200"
        className="absolute inset-0 size-full"
        animate={{ rotate: 360 }}
        transition={{ duration: 40, ease: 'linear', repeat: Infinity }}
      >
        <defs>
          <path id={pathId} d="M100,100 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0" />
        </defs>
        <text className={cn('fill-gold-light text-[11.5px] font-medium tracking-[0.32em]', textClassName)}>
          <textPath href={`#${pathId}`} {...(fit ? { textLength: CIRCUMFERENCE, lengthAdjust: 'spacing' } : {})}>
            {text}
          </textPath>
        </text>
      </motion.svg>
      <span aria-hidden className="absolute inset-[18%] rounded-full border border-gold/40" />
      <span className="absolute inset-[22%] grid place-items-center rounded-full bg-navy shadow-lift ring-1 ring-gold/30">
        <Image src={logoMark} alt="" className="h-[58%] w-auto" sizes="96px" />
      </span>
    </div>
  )
}
