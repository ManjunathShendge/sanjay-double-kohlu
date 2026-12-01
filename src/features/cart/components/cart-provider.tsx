'use client'

import { createContext, use, useCallback, useMemo, useState } from 'react'

// Client-side cart state for the header badge and "Add to cart" buttons.
// Interim only: items are not saved yet. Replace addItem with a Server Action
// in features/cart once the cart is stored in the database.

interface CartContextValue {
  count: number
  addItem: (sku: string, quantity?: number) => Promise<void>
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [count, setCount] = useState(0)

  const addItem = useCallback(async (_sku: string, quantity = 1) => {
    // Simulates the round trip a real cart request will take.
    await new Promise((resolve) => setTimeout(resolve, 450))
    setCount((c) => c + quantity)
  }, [])

  const value = useMemo(() => ({ count, addItem }), [count, addItem])
  return <CartContext value={value}>{children}</CartContext>
}

export function useCart() {
  const context = use(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
