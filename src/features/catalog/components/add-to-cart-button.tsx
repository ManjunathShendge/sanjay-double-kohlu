'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Check, Loader2, ShoppingBag } from 'lucide-react'
import { useEffect, useState } from 'react'

import { useCart } from '@/features/cart/components/cart-provider'
import { cn } from '@/lib/utils/format'

type State = 'idle' | 'adding' | 'added'

const labels: Record<State, { text: string; icon: React.ReactNode }> = {
  // The icon hides on narrow phones so the label stays on one line in a two-column grid.
  idle: { text: 'Add to Cart', icon: <ShoppingBag aria-hidden className="hidden size-4 min-[400px]:block" /> },
  adding: { text: 'Adding…', icon: <Loader2 aria-hidden className="size-4 animate-spin" /> },
  added: { text: 'Added', icon: <Check aria-hidden className="size-4" /> },
}

export function AddToCartButton({
  sku,
  productName,
  className,
  compact = false,
}: {
  sku: string
  productName: string
  className?: string
  compact?: boolean
}) {
  const { addItem } = useCart()
  const [state, setState] = useState<State>('idle')

  useEffect(() => {
    if (state !== 'added') return
    const timer = setTimeout(() => setState('idle'), 1800)
    return () => clearTimeout(timer)
  }, [state])

  async function handleClick() {
    if (state !== 'idle') return
    setState('adding')
    await addItem(sku)
    setState('added')
  }

  const label = labels[state]

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      aria-label={state === 'idle' ? `Add ${productName} to cart` : undefined}
      whileTap={{ scale: 0.97 }}
      className={cn(
        'relative inline-flex w-full items-center justify-center overflow-hidden rounded-btn font-medium uppercase transition-colors duration-500',
        'whitespace-nowrap',
        compact ? 'h-9 px-3 text-[0.65rem] tracking-[0.18em]' : 'h-11 px-2 text-[0.7rem] tracking-[0.2em] sm:px-4',
        state === 'added' ? 'bg-gold text-navy-ink' : 'bg-navy text-white hover:bg-navy-deep',
        className,
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={state}
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -14, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="inline-flex items-center gap-2"
        >
          {label.icon}
          {label.text}
        </motion.span>
      </AnimatePresence>
      <span role="status" className="sr-only">
        {state === 'added' ? `${productName} added to cart` : ''}
      </span>
    </motion.button>
  )
}
