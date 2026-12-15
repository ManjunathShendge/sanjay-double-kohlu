'use client'

import { Check, Link2, Share2 } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'

import { SocialIcon } from '@/components/layout/social-icon'
import { brand } from '@/lib/config/brand'
import { cn } from '@/lib/utils/format'

const subscribeNever = () => () => {}
const hasShareSheet = () => typeof navigator.share === 'function'

/** WhatsApp, the phone's share sheet and copy, for sending a location's address and map link. */
export function BranchShare({ name, address, mapsUrl, dark }: { name: string; address: string; mapsUrl: string; dark: boolean }) {
  const [copied, setCopied] = useState(false)
  // The share sheet only exists in some browsers, which the server cannot know.
  const canShare = useSyncExternalStore(subscribeNever, hasShareSheet, () => false)
  const text = `${brand.name}, ${name}\n${address}\n${mapsUrl}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked (for example, on an insecure origin); nothing to undo.
    }
  }

  async function share() {
    try {
      await navigator.share({ title: `${brand.name}, ${name}`, text: `${name}\n${address}`, url: mapsUrl })
    } catch {
      // The shopper closed the share sheet.
    }
  }

  const button = cn(
    'grid size-10 place-items-center rounded-full border transition-colors',
    dark ? 'border-white/25 text-gold-light hover:border-gold hover:bg-gold hover:text-navy-ink' : 'border-line text-navy hover:border-gold hover:bg-gold hover:text-navy-ink',
  )

  return (
    <div className="mt-4 flex items-center justify-between gap-3">
      <span className={cn('text-xs uppercase tracking-[0.16em]', dark ? 'text-white/60' : 'text-muted')}>Share</span>
      <div className="flex gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" aria-label={`Share ${name} on WhatsApp (opens in a new tab)`} className="grid size-10 place-items-center rounded-full bg-[#25D366] text-white transition-[filter] hover:brightness-95">
          <SocialIcon platform="WhatsApp" className="size-4" />
        </a>
        {canShare && (
          <button type="button" onClick={share} aria-label={`Share ${name}`} className={button}>
            <Share2 aria-hidden className="size-4" strokeWidth={1.5} />
          </button>
        )}
        <button type="button" onClick={copy} aria-label={copied ? 'Copied' : `Copy ${name} address and map link`} className={button}>
          {copied ? <Check aria-hidden className="size-4" strokeWidth={1.5} /> : <Link2 aria-hidden className="size-4" strokeWidth={1.5} />}
        </button>
        <span aria-live="polite" className="sr-only">{copied ? 'Address and map link copied' : ''}</span>
      </div>
    </div>
  )
}
