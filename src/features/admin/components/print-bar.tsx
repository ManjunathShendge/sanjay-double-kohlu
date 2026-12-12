'use client'

import { Loader2, Printer } from 'lucide-react'
import { useState } from 'react'

import { markSlipsPrintedAction } from '../actions'

/** Records the print on each order, then opens the browser's print dialog. Hidden on paper. */
export function PrintBar({ orderNumbers, label }: { orderNumbers: string[]; label: string }) {
  const [pending, setPending] = useState(false)
  async function print() {
    setPending(true)
    // Printing must still work if the record cannot be saved.
    try { await markSlipsPrintedAction({ orderNumbers }) } catch {}
    setPending(false)
    window.print()
  }
  return (
    <div className="mx-auto mb-6 flex max-w-3xl flex-wrap items-center justify-between gap-3 print:hidden">
      <p className="text-sm text-muted">{label}</p>
      <button type="button" onClick={print} disabled={pending}
        className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-btn bg-navy px-6 text-label font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-navy-deep disabled:opacity-60">
        {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Printer aria-hidden className="size-4" />}Print
      </button>
    </div>
  )
}
