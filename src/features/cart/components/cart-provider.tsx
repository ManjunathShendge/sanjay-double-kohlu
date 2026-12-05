'use client'

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react'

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
  type ResolvedCartLine,
  type StoredCartLine,
} from '../model'

interface CartContextValue {
  products: CatalogProduct[]
  lines: ResolvedCartLine[]
  count: number
  subtotalMinor: number
  isHydrated: boolean
  isOpen: boolean
  openCart: () => void
  closeCart: () => void
  addItem: (sku: string, quantity?: number) => Promise<{ ok: boolean; message: string }>
  setQuantity: (sku: string, quantity: number) => void
  removeItem: (sku: string) => void
  clear: () => void
  /** Sends any quantity change still waiting to be saved, and resolves once it is stored. */
  flushPendingSaves: () => Promise<void>
  couponCode: string
  /** Pass an empty string to remove the code. */
  setCouponCode: (code: string) => void
}

const COUPON_STORAGE_KEY = `${CART_STORAGE_KEY}:coupon`

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children, products: shopProducts }: { children: React.ReactNode; products: CatalogProduct[] }) {
  const [storedLines, setStoredLines] = useState<StoredCartLine[]>([])
  const [isHydrated, setIsHydrated] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  // The code the shopper entered. The server decides whether it applies.
  const [couponCode, setCouponCode] = useState('')
  const openCart = useCallback(() => setIsOpen(true), [])
  const closeCart = useCallback(() => setIsOpen(false), [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setCouponCode(window.localStorage.getItem(COUPON_STORAGE_KEY) ?? '')
        const localLines = parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY))
        // Browser storage mirrors the saved cart after every change, so an empty one means
        // there is nothing to load. Skipping the call keeps most page views off the server.
        if (localLines.length === 0) {
          setIsHydrated(true)
          return
        }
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
      if (couponCode) window.localStorage.setItem(COUPON_STORAGE_KEY, couponCode)
      else window.localStorage.removeItem(COUPON_STORAGE_KEY)
    } catch {
      // Keep cart operations usable when browser storage is unavailable.
    }
  }, [isHydrated, storedLines, couponCode])

  const lines = useMemo(() => resolveCartLines(shopProducts, storedLines), [shopProducts, storedLines])
  const count = useMemo(() => lines.reduce((total, line) => total + line.quantity, 0), [lines])
  const cartSubtotalMinor = useMemo(() => subtotalMinor(lines), [lines])

  const addItem = useCallback(async (sku: string, quantity = 1) => {
    const match = resolveVariant(shopProducts, sku)
    if (!match) return { ok: false, message: 'This item is not available in the catalog.' }
    if (!match.variant.active) return { ok: false, message: 'This selected pack is currently unavailable.' }
    if (!Number.isInteger(quantity) || quantity < 1) return { ok: false, message: 'Choose a valid quantity.' }

    const serverResult = await addCartItemAction(sku, quantity)
    if (serverResult.ok) {
      setStoredLines(serverResult.lines)
      setIsOpen(true)
      return { ok: true, message: `${match.product.name}, ${match.variant.label} added to cart.` }
    }
    if (serverResult.message === 'Database cart is not configured.') {
      setStoredLines((current) => mergeCartLine(current, sku, quantity))
      setIsOpen(true)
      return { ok: true, message: `${match.product.name}, ${match.variant.label} added to cart.` }
    }
    return serverResult
  }, [shopProducts])

  // Quantity taps update the screen at once but are saved once the customer pauses,
  // so tapping + five times sends one request instead of five.
  const pendingSaves = useRef(new Map<string, number>())
  const latestQuantity = useRef(new Map<string, number>())
  useEffect(() => {
    const timers = pendingSaves.current
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [])

  const setQuantity = useCallback((sku: string, quantity: number) => {
    if (!Number.isInteger(quantity)) return
    const safeQuantity = Math.min(CART_MAX_QUANTITY, Math.max(1, quantity))
    setStoredLines((current) => current.map((line) => line.sku === sku
      ? { ...line, quantity: safeQuantity }
      : line))
    const pending = pendingSaves.current
    window.clearTimeout(pending.get(sku))
    latestQuantity.current.set(sku, safeQuantity)
    pending.set(sku, window.setTimeout(() => {
      pending.delete(sku)
      latestQuantity.current.delete(sku)
      void setCartQuantityAction(sku, safeQuantity).then((result) => {
        // A reply that lands while newer taps are waiting would undo them on screen.
        if (result.ok && pending.size === 0) setStoredLines(result.lines)
      })
    }, 400))
  }, [])

  const flushPendingSaves = useCallback(async () => {
    const waiting = [...latestQuantity.current]
    pendingSaves.current.forEach((timer) => window.clearTimeout(timer))
    pendingSaves.current.clear()
    latestQuantity.current.clear()
    await Promise.all(waiting.map(([sku, quantity]) => setCartQuantityAction(sku, quantity)))
  }, [])

  const removeItem = useCallback((sku: string) => {
    window.clearTimeout(pendingSaves.current.get(sku))
    pendingSaves.current.delete(sku)
    latestQuantity.current.delete(sku)
    setStoredLines((current) => current.filter((line) => line.sku !== sku))
    void removeCartItemAction(sku).then((result) => {
      if (result.ok) setStoredLines(result.lines)
    })
  }, [])

  const clear = useCallback(() => {
    pendingSaves.current.forEach((timer) => window.clearTimeout(timer))
    pendingSaves.current.clear()
    latestQuantity.current.clear()
    setStoredLines([])
    setCouponCode('')
    void clearCartAction()
  }, [])

  const value = useMemo<CartContextValue>(() => ({
    products: shopProducts,
    lines,
    count,
    subtotalMinor: cartSubtotalMinor,
    isHydrated,
    isOpen,
    openCart,
    closeCart,
    addItem,
    setQuantity,
    removeItem,
    clear,
    flushPendingSaves,
    couponCode,
    setCouponCode,
  }), [shopProducts, lines, count, cartSubtotalMinor, isHydrated, isOpen, openCart, closeCart, addItem, setQuantity, removeItem, clear, flushPendingSaves, couponCode])

  return <CartContext value={value}>{children}</CartContext>
}

export function useCart() {
  const context = use(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
