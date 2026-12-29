'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { BrandLoader } from '@/components/ui/brand-loader'

/** How long the loader stays up on every page change, even when the page is ready sooner. */
const MIN_VISIBLE_MS = 3500

/**
 * Covers the page with the brand loader when a shopper moves to another page,
 * and keeps it up for at least MIN_VISIBLE_MS and until the new page has arrived.
 */
export function NavigationLoader() {
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)
  const startedAt = useRef(0)
  const fromPath = useRef(pathname)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    const start = () => {
      clearTimeout(timer.current)
      startedAt.current = Date.now()
      fromPath.current = window.location.pathname
      setVisible(true)
    }
    const onClick = (event: MouseEvent) => {
      // No defaultPrevented check: Next.js Link cancels every click itself to navigate in-app.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = (event.target as Element | null)?.closest('a')
      if (!link || link.target && link.target !== '_self' || link.hasAttribute('download')) return
      const url = new URL(link.href, window.location.href)
      // Only other pages of this site; filters, anchors and external links skip the loader.
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return
      start()
    }
    const onPopState = () => {
      if (window.location.pathname !== fromPath.current) start()
    }
    document.addEventListener('click', onClick)
    window.addEventListener('popstate', onPopState)
    return () => {
      document.removeEventListener('click', onClick)
      window.removeEventListener('popstate', onPopState)
    }
  }, [])

  // Once the new page is in place, hide the loader after the rest of the minimum time.
  useEffect(() => {
    if (!visible || pathname === fromPath.current) return
    fromPath.current = pathname
    timer.current = setTimeout(() => setVisible(false), Math.max(0, MIN_VISIBLE_MS - (Date.now() - startedAt.current)))
  }, [pathname, visible])

  // A link that leads nowhere new (a redirect back here, a failed load) must not trap the shopper.
  useEffect(() => {
    if (!visible) return
    const failsafe = setTimeout(() => setVisible(false), MIN_VISIBLE_MS + 8000)
    return () => clearTimeout(failsafe)
  }, [visible])

  useEffect(() => () => clearTimeout(timer.current), [])

  if (!visible) return null
  return (
    <div className="fixed inset-0 z-70 grid place-items-center bg-ivory">
      <BrandLoader />
    </div>
  )
}
