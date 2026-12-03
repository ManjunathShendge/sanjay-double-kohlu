'use client'

import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react'

import type { CatalogProduct } from '@/features/catalog/model'
import {
  addCartItemAction,
  clearCartAction,
  getCartAction,
  removeCartItemAction,
  setCartQuantityAction,
  syncCartAction,
} from '../actions'
import {
  CART_MAX_QUANTITY,
  CART_STORAGE_KEY,
  CART_STORAGE_VERSION,
  mergeCartLine,
  parseStoredCart,
  resolveCartLines,
  resolveVariant,
  subtotalMinor,
  type CartSnapshot,
  type ResolvedCartLine,
  type StoredCartLine,
} from '../model'

interface CartContextValue {
  products: CatalogProduct[]
  lines: ResolvedCartLine[]
  count: number
  subtotalMinor: number
  isHydrated: boolean
  preview: CartSnapshot | null
  addItem: (sku: string, quantity?: number) => Promise<{ ok: boolean; message: string }>
  setQuantity: (sku: string, quantity: number) => void
  removeItem: (sku: string) => void
  clear: () => void
  createPreview: (customer: CartSnapshot['customer']) => CartSnapshot | null
  clearPreview: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children, products: shopProducts }: { children: React.ReactNode; products: CatalogProduct[] }) {
  const [storedLines, setStoredLines] = useState<StoredCartLine[]>([])
  const [isHydrated, setIsHydrated] = useState(false)
  const [preview, setPreview] = useState<CartSnapshot | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const localLines = parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY))
        void getCartAction().then(async (serverCart) => {
          if (!serverCart.ok) {
            setStoredLines(localLines)
            return
          }
          if (serverCart.lines.length === 0 && localLines.length > 0) {
            const synced = await syncCartAction(localLines)
            setStoredLines(synced.ok ? synced.lines : localLines)
          } else {
            setStoredLines(serverCart.lines)
          }
        }).catch(() => {
          setStoredLines(localLines)
        }).finally(() => setIsHydrated(true))
      } catch {
        setStoredLines([])
        setIsHydrated(true)
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!isHydrated) return
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({
        version: CART_STORAGE_VERSION,
        lines: storedLines,
      }))
    } catch {
      // Keep cart operations usable when browser storage is unavailable.
    }
  }, [isHydrated, storedLines])

  const lines = useMemo(() => resolveCartLines(shopProducts, storedLines), [shopProducts, storedLines])
  const count = useMemo(() => lines.reduce((total, line) => total + line.quantity, 0), [lines])
  const cartSubtotalMinor = useMemo(() => subtotalMinor(lines), [lines])

  const addItem = useCallback(async (sku: string, quantity = 1) => {
    const match = resolveVariant(shopProducts, sku)
    if (!match) return { ok: false, message: 'This item is not available in the catalog.' }
    if (!match.variant.active) return { ok: false, message: 'This selected pack is currently unavailable.' }
    if (!Number.isInteger(quantity) || quantity < 1) return { ok: false, message: 'Choose a valid quantity.' }

    await new Promise((resolve) => setTimeout(resolve, 180))
    const serverResult = await addCartItemAction(sku, quantity)
    if (serverResult.ok) {
      setStoredLines(serverResult.lines)
      return { ok: true, message: `${match.product.name}, ${match.variant.label} added to cart.` }
    }
    if (serverResult.message === 'Database cart is not configured.') {
      setStoredLines((current) => mergeCartLine(current, sku, quantity))
      return { ok: true, message: `${match.product.name}, ${match.variant.label} added to the frontend preview cart.` }
    }
    return serverResult
  }, [shopProducts])

  const setQuantity = useCallback((sku: string, quantity: number) => {
    if (!Number.isInteger(quantity)) return
    const safeQuantity = Math.min(CART_MAX_QUANTITY, Math.max(1, quantity))
    setStoredLines((current) => current.map((line) => line.sku === sku
      ? { ...line, quantity: safeQuantity }
      : line))
    void setCartQuantityAction(sku, safeQuantity).then((result) => {
      if (result.ok) setStoredLines(result.lines)
    })
  }, [])

  const removeItem = useCallback((sku: string) => {
    setStoredLines((current) => current.filter((line) => line.sku !== sku))
    void removeCartItemAction(sku).then((result) => {
      if (result.ok) setStoredLines(result.lines)
    })
  }, [])

  const clear = useCallback(() => {
    setStoredLines([])
    void clearCartAction()
  }, [])

  const createPreview = useCallback((customer: CartSnapshot['customer']) => {
    const snapshotLines = resolveCartLines(shopProducts, storedLines)
    if (!snapshotLines.length || snapshotLines.some((line) => !line.available)) return null
    const snapshot: CartSnapshot = {
      reference: `DEMO-${Date.now().toString(36).toUpperCase().slice(-8)}`,
      createdAt: new Date().toISOString(),
      lines: snapshotLines,
      subtotalMinor: subtotalMinor(snapshotLines),
      customer,
    }
    setPreview(snapshot)
    return snapshot
  }, [shopProducts, storedLines])

  const value = useMemo<CartContextValue>(() => ({
    products: shopProducts,
    lines,
    count,
    subtotalMinor: cartSubtotalMinor,
    isHydrated,
    preview,
    addItem,
    setQuantity,
    removeItem,
    clear,
    createPreview,
    clearPreview: () => setPreview(null),
  }), [shopProducts, lines, count, cartSubtotalMinor, isHydrated, preview, addItem, setQuantity, removeItem, clear, createPreview])

  return <CartContext value={value}>{children}</CartContext>
}

export function useCart() {
  const context = use(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
