'use client'

import { Loader2, Minus, Plus, Search } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'

import { activeVariants, type CatalogProduct } from '@/features/catalog/model'
import {
  EMPTY_SCOPE, PROMOTION_TYPE_LABEL, checkPromotion, parsePromotion, promotionLine, quotePromotions, validatePromotion,
  type Promotion, type PromotionErrors, type PromotionScope, type PromotionType,
} from '@/features/promotions/model'
import { cn, formatINRMinor } from '@/lib/utils/format'

import { savePromotionAction } from '../actions'

interface Values {
  name: string
  usesCode: boolean
  code: string
  type: PromotionType
  percentOff: string
  amountOff: string
  buyQuantity: string
  getQuantity: string
  maxDiscount: string
  minSpend: string
  minQuantity: string
  startsAt: string
  endsAt: string
  usageLimit: string
  perCustomerLimit: string
  stackable: boolean
  scope: PromotionScope
}

const TYPE_HINT: Record<PromotionType, string> = {
  percentage: 'A share off eligible items, with an optional cap.',
  fixed: 'A rupee amount off eligible items.',
  free_shipping: 'Removes the delivery charge.',
  buy_x_get_y: 'The cheapest items in each group are free or discounted.',
}

// Schedules are entered and shown in India time, whatever the device's clock says.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000
const toIndiaInput = (iso: string | null) => (iso ? new Date(Date.parse(iso) + IST_OFFSET_MS).toISOString().slice(0, 16) : '')
const fromIndiaInput = (value: string) => (value ? new Date(`${value}:00+05:30`).toISOString() : null)

const text = (value: number | null, divisor = 1) => (value === null ? '' : String(value / divisor))
const toNumber = (value: string) => (value.trim() === '' ? null : Number(value))
const toPaise = (value: string) => {
  const rupees = toNumber(value)
  return rupees === null ? null : Math.round(rupees * 100)
}

function initialValues(promotion?: Promotion): Values {
  return {
    name: promotion?.name ?? '',
    usesCode: promotion ? promotion.code !== null : true,
    code: promotion?.code ?? '',
    type: promotion?.type ?? 'percentage',
    percentOff: text(promotion?.percentOff ?? (promotion?.type === 'buy_x_get_y' ? 100 : null)),
    amountOff: text(promotion?.amountOffMinor ?? null, 100),
    buyQuantity: text(promotion?.buyQuantity ?? null),
    getQuantity: text(promotion?.getQuantity ?? null),
    maxDiscount: text(promotion?.maxDiscountMinor ?? null, 100),
    minSpend: promotion?.minSpendMinor ? text(promotion.minSpendMinor, 100) : '',
    minQuantity: promotion?.minQuantity ? String(promotion.minQuantity) : '',
    startsAt: toIndiaInput(promotion?.startsAt ?? null),
    endsAt: toIndiaInput(promotion?.endsAt ?? null),
    usageLimit: text(promotion?.usageLimit ?? null),
    perCustomerLimit: text(promotion?.perCustomerLimit ?? null),
    stackable: promotion?.stackable ?? false,
    scope: promotion?.scope ?? EMPTY_SCOPE,
  }
}

/** The settings as the server receives them. Settings hidden for the chosen type are dropped there too. */
function toPayload(values: Values) {
  return {
    name: values.name, code: values.usesCode ? values.code : null, type: values.type,
    percentOff: toNumber(values.percentOff), amountOffMinor: toPaise(values.amountOff),
    buyQuantity: toNumber(values.buyQuantity), getQuantity: toNumber(values.getQuantity),
    maxDiscountMinor: toPaise(values.maxDiscount), minSpendMinor: toPaise(values.minSpend) ?? 0,
    minQuantity: toNumber(values.minQuantity) ?? 0,
    startsAt: fromIndiaInput(values.startsAt), endsAt: fromIndiaInput(values.endsAt),
    usageLimit: toNumber(values.usageLimit), perCustomerLimit: toNumber(values.perCustomerLimit),
    stackable: values.stackable, scope: values.scope,
  }
}

const input = 'h-11 w-full rounded-btn border border-line bg-white px-3.5 text-sm text-navy outline-none focus:border-gold'
const card = 'rounded-card border border-line bg-surface p-6'

export function PromotionForm({ promotion, products, collections, otherPromotions, shippingMinor }: {
  promotion?: Promotion
  products: CatalogProduct[]
  collections: Array<{ id: string; title: string }>
  /** Live offers, so the preview shows how this one interacts with them. */
  otherPromotions: Promotion[]
  shippingMinor: number
}) {
  const router = useRouter()
  const [values, setValues] = useState(() => initialValues(promotion))
  const [serverErrors, setServerErrors] = useState<PromotionErrors>({})
  const [showErrors, setShowErrors] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null)
  const [pending, startTransition] = useTransition()

  const payload = toPayload(values)
  const draft: Promotion = { ...parsePromotion(payload), id: promotion?.id ?? 'new', status: 'active' }
  const errors: PromotionErrors = showErrors ? { ...validatePromotion(draft), ...serverErrors } : serverErrors
  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
    setServerErrors({})
    setResult(null)
  }
  const setScope = (key: keyof PromotionScope, ids: string[]) => set('scope', { ...values.scope, [key]: ids })
  const packSizes = useMemo(() => [...new Set(products.flatMap((product) => activeVariants(product).flatMap((v) => v.packSize ?? [])))].sort(), [products])
  const collectionOptions = collections.map((collection) => ({ value: collection.id, label: collection.title }))

  function save(activate: boolean) {
    setShowErrors(true)
    if (Object.keys(validatePromotion(draft)).length) {
      setResult({ ok: false, message: 'Please review the highlighted settings.' })
      return
    }
    startTransition(async () => {
      try {
        const saved = await savePromotionAction({ id: promotion?.id, promotion: payload, activate })
        if (!saved.ok) {
          setServerErrors(saved.errors ?? {})
          setResult({ ok: false, message: saved.message })
          return
        }
        setResult({ ok: true, message: activate ? 'Saved and activated.' : 'Saved.' })
        if (promotion) router.refresh()
        else router.push(`/admin/promotions/${saved.id}`)
      } catch {
        setResult({ ok: false, message: 'Could not save. Try again.' })
      }
    })
  }

  const usesPercent = values.type === 'percentage' || values.type === 'buy_x_get_y'
  return (
    <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <form onSubmit={(event) => { event.preventDefault(); save(false) }} noValidate className="flex flex-col gap-6">
        <section aria-labelledby="basics" className={card}>
          <h2 id="basics" className="font-display text-2xl text-navy">Basics</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field id="name" label="Name shoppers see" error={errors.name} className="sm:col-span-2">
              <input id="name" value={values.name} onChange={(e) => set('name', e.target.value)} maxLength={80} placeholder="Diwali offer" className={input} />
            </Field>
            <fieldset className="sm:col-span-2">
              <legend className="text-sm font-medium text-navy">How shoppers get it</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                <Toggle pressed={values.usesCode} onClick={() => set('usesCode', true)}>With a coupon code</Toggle>
                <Toggle pressed={!values.usesCode} onClick={() => set('usesCode', false)}>Automatically</Toggle>
              </div>
            </fieldset>
            {values.usesCode && (
              <Field id="code" label="Coupon code" hint="Letters, numbers and hyphens. Shoppers can type it in any case." error={errors.code}>
                <input id="code" value={values.code} onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s/g, ''))} maxLength={30} placeholder="DIWALI10" className={cn(input, 'font-mono uppercase')} />
              </Field>
            )}
          </div>
        </section>

        <section aria-labelledby="offer" className={card}>
          <h2 id="offer" className="font-display text-2xl text-navy">Offer</h2>
          <div role="radiogroup" aria-labelledby="offer" className="mt-5 grid gap-3 sm:grid-cols-2">
            {(Object.keys(PROMOTION_TYPE_LABEL) as PromotionType[]).map((type) => (
              <button key={type} type="button" role="radio" aria-checked={values.type === type}
                onClick={() => setValues((current) => ({ ...current, type, percentOff: type === 'buy_x_get_y' && !current.percentOff ? '100' : current.percentOff }))}
                className={cn('cursor-pointer rounded-btn border p-4 text-left transition-colors', values.type === type ? 'border-navy bg-navy-soft' : 'border-line hover:border-navy/50')}>
                <span className="block text-sm font-medium text-navy">{PROMOTION_TYPE_LABEL[type]}</span>
                <span className="mt-1 block text-xs text-muted">{TYPE_HINT[type]}</span>
              </button>
            ))}
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            {values.type === 'buy_x_get_y' && <>
              <Field id="buy" label="Shopper buys" error={errors.buyQuantity}>
                <input id="buy" value={values.buyQuantity} onChange={(e) => set('buyQuantity', e.target.value)} inputMode="numeric" placeholder="2" className={input} />
              </Field>
              <Field id="get" label="And gets" error={errors.getQuantity}>
                <input id="get" value={values.getQuantity} onChange={(e) => set('getQuantity', e.target.value)} inputMode="numeric" placeholder="1" className={input} />
              </Field>
            </>}
            {usesPercent && (
              <Field id="percent" label={values.type === 'percentage' ? 'Percentage off' : 'Off those items (%)'} hint={values.type === 'buy_x_get_y' ? '100 makes them free.' : undefined} error={errors.value}>
                <input id="percent" value={values.percentOff} onChange={(e) => set('percentOff', e.target.value)} inputMode="numeric" placeholder="10" className={input} />
              </Field>
            )}
            {values.type === 'fixed' && (
              <Field id="amount" label="Amount off (₹)" error={errors.value}>
                <input id="amount" value={values.amountOff} onChange={(e) => set('amountOff', e.target.value)} inputMode="decimal" placeholder="100" className={input} />
              </Field>
            )}
            {usesPercent && (
              <Field id="max" label="Maximum discount (₹)" hint="Optional cap." error={errors.maxDiscount}>
                <input id="max" value={values.maxDiscount} onChange={(e) => set('maxDiscount', e.target.value)} inputMode="decimal" placeholder="No cap" className={input} />
              </Field>
            )}
          </div>
          {values.type === 'free_shipping' && shippingMinor === 0 && (
            <p className="mt-4 rounded-btn bg-gold-soft px-4 py-3 text-sm text-gold-ink">Delivery is currently free on every order, so this offer saves nothing until a delivery charge is set.</p>
          )}
        </section>

        <section aria-labelledby="items" className={card}>
          <h2 id="items" className="font-display text-2xl text-navy">Eligible items</h2>
          <p className="mt-1 text-sm text-muted">Leave categories and products empty to include every item. Minimum spend and the discount count eligible items only.</p>
          <div className="mt-5 flex flex-col gap-5">
            <ChipGroup label="Categories" options={collectionOptions} selected={values.scope.collectionIds} onChange={(ids) => setScope('collectionIds', ids)} />
            <ProductPicker label="Products" products={products} selected={values.scope.productIds} onChange={(ids) => setScope('productIds', ids)} />
            <ChipGroup label="Pack sizes" hint="Only these sizes qualify. Leave empty for every size." options={packSizes.map((size) => ({ value: size, label: size }))} selected={values.scope.packSizes} onChange={(ids) => setScope('packSizes', ids)} />
            <details className="rounded-btn border border-line p-4" open={values.scope.excludedProductIds.length + values.scope.excludedCollectionIds.length > 0}>
              <summary className="cursor-pointer text-sm font-medium text-navy">Exclusions</summary>
              <div className="mt-4 flex flex-col gap-5">
                <ChipGroup label="Excluded categories" options={collectionOptions} selected={values.scope.excludedCollectionIds} onChange={(ids) => setScope('excludedCollectionIds', ids)} />
                <ProductPicker label="Excluded products" products={products} selected={values.scope.excludedProductIds} onChange={(ids) => setScope('excludedProductIds', ids)} />
              </div>
            </details>
            {errors.scope && <p role="alert" className="text-sm text-crimson">{errors.scope}</p>}
          </div>
        </section>

        <section aria-labelledby="limits" className={card}>
          <h2 id="limits" className="font-display text-2xl text-navy">Conditions &amp; limits</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field id="min-spend" label="Minimum spend on eligible items (₹)" error={errors.minSpend}>
              <input id="min-spend" value={values.minSpend} onChange={(e) => set('minSpend', e.target.value)} inputMode="decimal" placeholder="None" className={input} />
            </Field>
            <Field id="min-quantity" label="Minimum eligible items" error={errors.minQuantity}>
              <input id="min-quantity" value={values.minQuantity} onChange={(e) => set('minQuantity', e.target.value)} inputMode="numeric" placeholder="None" className={input} />
            </Field>
            <Field id="usage" label="Total uses" hint="Across all shoppers." error={errors.usageLimit}>
              <input id="usage" value={values.usageLimit} onChange={(e) => set('usageLimit', e.target.value)} inputMode="numeric" placeholder="Unlimited" className={input} />
            </Field>
            <Field id="per-customer" label="Uses per shopper" hint="Counted by email address." error={errors.perCustomerLimit}>
              <input id="per-customer" value={values.perCustomerLimit} onChange={(e) => set('perCustomerLimit', e.target.value)} inputMode="numeric" placeholder="Unlimited" className={input} />
            </Field>
            <Field id="starts" label="Starts (India time)" hint="Empty starts on activation.">
              <input id="starts" type="datetime-local" value={values.startsAt} onChange={(e) => set('startsAt', e.target.value)} className={input} />
            </Field>
            <Field id="ends" label="Ends (India time)" hint="Empty runs until paused." error={errors.endsAt}>
              <input id="ends" type="datetime-local" value={values.endsAt} onChange={(e) => set('endsAt', e.target.value)} className={input} />
            </Field>
          </div>
          <label className="mt-6 flex cursor-pointer items-start gap-3">
            <input type="checkbox" checked={values.stackable} onChange={(e) => set('stackable', e.target.checked)} className="mt-1 size-4 accent-navy" />
            <span>
              <span className="block text-sm font-medium text-navy">Can be combined with other offers</span>
              <span className="block text-xs text-muted">Combined offers apply in a fixed order (buy X get Y, then percentages, then amounts, then shipping), each on what is left. Otherwise the shopper gets whichever single offer saves the most.</span>
            </span>
          </label>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending}
            className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-btn border border-navy px-5 text-label font-medium uppercase tracking-[0.16em] text-navy transition-colors hover:bg-navy hover:text-white disabled:opacity-60">
            {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}{promotion ? 'Save changes' : 'Save draft'}
          </button>
          {promotion?.status !== 'active' && (
            <button type="button" disabled={pending} onClick={() => save(true)}
              className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-btn bg-navy px-6 text-label font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-navy-deep disabled:opacity-60">
              Save and activate
            </button>
          )}
          {result && <p role={result.ok ? 'status' : 'alert'} className={cn('text-sm', result.ok ? 'text-navy' : 'text-crimson')}>{result.message}</p>}
        </div>
      </form>

      <PromotionPreview draft={draft} products={products} otherPromotions={otherPromotions} shippingMinor={shippingMinor} />
    </div>
  )
}

/** Prices a sample cart with the offer as if it were live now, using the checkout's own calculation. */
function PromotionPreview({ draft, products, otherPromotions, shippingMinor }: { draft: Promotion; products: CatalogProduct[]; otherPromotions: Promotion[]; shippingMinor: number }) {
  const packs = useMemo(() => products.flatMap((product) => activeVariants(product).map((variant) => ({ product, variant }))), [products])
  const [cart, setCart] = useState<Array<{ sku: string; quantity: number }>>(() => packs.slice(0, 2).map((pack) => ({ sku: pack.variant.sku, quantity: 1 })))
  const [withOthers, setWithOthers] = useState(true)
  const [adding, setAdding] = useState('')

  const now = new Date()
  const live = { ...draft, startsAt: null, endsAt: null }
  const lines = cart.flatMap((item) => {
    const pack = packs.find((p) => p.variant.sku === item.sku)
    return pack ? [promotionLine(pack.product, pack.variant, item.quantity)] : []
  })
  const quote = quotePromotions({ lines, shippingMinor, promotions: withOthers ? [...otherPromotions, live] : [live], couponCode: draft.code, now })
  const subtotal = lines.reduce((total, line) => total + line.unitPriceMinor * line.quantity, 0)
  const check = checkPromotion(live, lines, now)
  const applied = quote.deductions.some((deduction) => deduction.promotionId === draft.id)
  const note = applied ? null
    : !check.ok ? check.message
    : quote.couponError ?? 'Another live offer saves more, so this one would not apply.'
  const setQuantity = (sku: string, quantity: number) =>
    setCart((current) => (quantity < 1 ? current.filter((item) => item.sku !== sku) : current.map((item) => (item.sku === sku ? { ...item, quantity: Math.min(99, quantity) } : item))))

  return (
    <aside aria-labelledby="preview" className={cn(card, 'xl:sticky xl:top-24')}>
      <h2 id="preview" className="font-display text-2xl text-navy">Preview</h2>
      <p className="mt-1 text-xs text-muted">A sample cart, priced as if this offer were live now.</p>
      <ul className="mt-4 divide-y divide-line">
        {cart.map((item) => {
          const pack = packs.find((p) => p.variant.sku === item.sku)
          if (!pack) return null
          return (
            <li key={item.sku} className="flex items-center gap-3 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-navy">{pack.product.name}</span>
                <span className="block text-xs text-muted">{pack.variant.label} · {formatINRMinor(Math.round(pack.variant.price * 100))}</span>
              </span>
              <span className="flex items-center rounded-btn border border-line">
                <button type="button" onClick={() => setQuantity(item.sku, item.quantity - 1)} aria-label={`One fewer ${pack.product.name}`} className="grid size-8 cursor-pointer place-items-center text-navy"><Minus aria-hidden className="size-3.5" /></button>
                <span className="w-6 text-center text-sm text-navy">{item.quantity}</span>
                <button type="button" onClick={() => setQuantity(item.sku, item.quantity + 1)} aria-label={`One more ${pack.product.name}`} className="grid size-8 cursor-pointer place-items-center text-navy"><Plus aria-hidden className="size-3.5" /></button>
              </span>
            </li>
          )
        })}
      </ul>
      <label htmlFor="preview-add" className="sr-only">Add a pack to the sample cart</label>
      <select id="preview-add" value={adding}
        onChange={(e) => { if (e.target.value) setCart((current) => (current.some((item) => item.sku === e.target.value) ? current : [...current, { sku: e.target.value, quantity: 1 }])); setAdding('') }}
        className={cn(input, 'mt-3')}>
        <option value="">Add a pack…</option>
        {packs.map(({ product, variant }) => <option key={variant.sku} value={variant.sku}>{product.name} · {variant.label}</option>)}
      </select>
      <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-muted">
        <input type="checkbox" checked={withOthers} onChange={(e) => setWithOthers(e.target.checked)} className="size-4 accent-navy" />
        Include the {otherPromotions.length} other live {otherPromotions.length === 1 ? 'offer' : 'offers'}
      </label>

      <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
        <Row label="Subtotal" value={formatINRMinor(subtotal)} />
        {quote.deductions.map((deduction) => (
          <Row key={deduction.promotionId} label={`${deduction.name}${deduction.code ? ` (${deduction.code})` : ''}`} value={`−${formatINRMinor(deduction.amountMinor)}`} highlight={deduction.promotionId === draft.id} />
        ))}
        <Row label="Delivery" value={shippingMinor ? formatINRMinor(shippingMinor) : 'Free'} />
        <Row label="Total" value={formatINRMinor(subtotal + shippingMinor - quote.itemDiscountMinor - quote.shippingDiscountMinor)} strong />
      </dl>
      {note && <p className="mt-4 rounded-btn bg-parchment px-3.5 py-2.5 text-sm text-ink">{note}</p>}
    </aside>
  )
}

function Row({ label, value, strong, highlight }: { label: string; value: string; strong?: boolean; highlight?: boolean }) {
  return (
    <div className={cn('flex justify-between gap-4', strong ? 'border-t border-line pt-2 font-medium text-navy' : 'text-muted', highlight && 'text-crimson')}>
      <dt className="min-w-0">{label}</dt><dd className="shrink-0">{value}</dd>
    </div>
  )
}

function Field({ id, label, hint, error, className, children }: { id: string; label: string; hint?: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-navy">{label}</label>
      {children}
      {error ? <p role="alert" className="mt-1.5 text-xs text-crimson">{error}</p> : hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  )
}

function Toggle({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick}
      className={cn('inline-flex min-h-10 cursor-pointer items-center rounded-full border px-4 text-sm transition-colors', pressed ? 'border-navy bg-navy text-white' : 'border-line bg-surface text-navy hover:border-navy/50')}>
      {children}
    </button>
  )
}

const toggleId = (selected: string[], id: string) => (selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id])

function ChipGroup({ label, hint, options, selected, onChange }: { label: string; hint?: string; options: Array<{ value: string; label: string }>; selected: string[]; onChange: (ids: string[]) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-navy">{label}</legend>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.length ? options.map((option) => (
          <Toggle key={option.value} pressed={selected.includes(option.value)} onClick={() => onChange(toggleId(selected, option.value))}>{option.label}</Toggle>
        )) : <span className="text-sm text-muted">None in the published catalog yet.</span>}
      </div>
    </fieldset>
  )
}

function ProductPicker({ label, products, selected, onChange }: { label: string; products: CatalogProduct[]; selected: string[]; onChange: (ids: string[]) => void }) {
  const [query, setQuery] = useState('')
  const shown = products.filter((product) => product.name.toLowerCase().includes(query.trim().toLowerCase()))
  const searchId = `${label.replace(/\s/g, '-').toLowerCase()}-search`
  return (
    <fieldset>
      <legend className="text-sm font-medium text-navy">{label}{selected.length > 0 && <span className="text-muted"> · {selected.length} chosen</span>}</legend>
      <div className="relative mt-2">
        <label htmlFor={searchId} className="sr-only">Search {label.toLowerCase()}</label>
        <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input id={searchId} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products" className={cn(input, 'pl-10')} />
      </div>
      <ul className="mt-2 max-h-56 overflow-y-auto rounded-btn border border-line">
        {shown.map((product) => (
          <li key={product.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 text-sm text-navy hover:bg-ivory">
              <input type="checkbox" checked={selected.includes(product.id)} onChange={() => onChange(toggleId(selected, product.id))} className="size-4 accent-navy" />
              {product.name}
            </label>
          </li>
        ))}
        {!shown.length && <li className="px-3.5 py-2.5 text-sm text-muted">No products match.</li>}
      </ul>
    </fieldset>
  )
}
