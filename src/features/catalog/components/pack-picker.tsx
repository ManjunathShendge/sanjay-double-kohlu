'use client'

import { Check } from 'lucide-react'
import { Select } from '@/components/ui/select'
import type { CatalogVariant } from '../model'
import { cn, formatINR } from '@/lib/utils/format'

/** Up to this many packs show as tiles; longer lists, such as ghee's 23 sizes, use a dropdown. */
const MAX_TILES = 6

/**
 * The pack size choice for one product. A product with a single pack shows no
 * picker, since there is nothing to choose.
 */
export function PackPicker({ variants, sku, soldOut = [], onChange, compact = false }: {
  variants: CatalogVariant[]
  sku: string | undefined
  soldOut?: string[]
  onChange: (sku: string) => void
  compact?: boolean
}) {
  if (variants.length < 2) return null
  if (variants.length > MAX_TILES) {
    const options = variants.map((v) => ({
      value: v.sku, label: `${v.label} · ${formatINR(v.price)}`,
      hint: [v.packType && v.packType[0].toUpperCase() + v.packType.slice(1), soldOut.includes(v.sku) && 'Sold out'].filter(Boolean).join(' · ') || undefined,
    }))
    return <div>
      <Select label="Choose your pack" labelClassName="text-xs font-medium uppercase tracking-[0.16em] text-navy" size="lg" options={options} value={sku} onChange={onChange} />
      <p className="mt-2 text-xs text-muted">{variants.length} sizes available</p>
    </div>
  }

  return <fieldset><legend className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-navy">Choose your pack</legend>
    <div className="grid grid-cols-2 gap-3">
      {variants.map((v) => {
        const selected = sku === v.sku
        return <button key={v.sku} type="button" aria-pressed={selected} onClick={() => onChange(v.sku)} className={cn('cursor-pointer border text-left transition-colors', compact ? 'min-h-18 px-3 py-3' : 'min-h-20 p-4', selected ? 'border-navy bg-navy text-white' : 'border-line bg-surface text-navy hover:border-navy')}>
          <span className={cn('flex items-center justify-between gap-2 text-sm', compact && 'font-medium')}>{v.label}{selected && <Check aria-hidden className="size-4 shrink-0" />}</span>
          <span className={cn('block', compact ? 'mt-1 text-xs' : 'mt-2 text-sm', compact && (selected ? 'text-white/80' : 'text-muted'))}>{formatINR(v.price)}{soldOut.includes(v.sku) && <span className={cn('ml-2 text-xs uppercase tracking-[0.14em]', selected ? 'text-gold-light' : 'text-crimson')}>Sold out</span>}</span>
        </button>
      })}
    </div>
  </fieldset>
}
