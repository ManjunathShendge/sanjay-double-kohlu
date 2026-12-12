'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Check, Minus, Plus } from 'lucide-react'
import { activeVariants, type CatalogProduct, type CatalogCollection } from '../model'
import { ProductVisual } from './product-visual'
import { AddToCartButton } from './add-to-cart-button'
import { getSoldOutSkusAction } from '@/features/inventory/actions'
import { PincodeChecker } from '@/features/shipping/components/pincode-checker'
import { cn, formatINR } from '@/lib/utils/format'

export function ProductDetails({ product, collections }: { product: CatalogProduct; collections: CatalogCollection[] }) {
  const variants = activeVariants(product)
  const [sku, setSku] = useState(variants[0]?.sku)
  const [quantity, setQuantity] = useState(1)
  const [soldOut, setSoldOut] = useState<string[]>([])
  const chosen = variants.find((v) => v.sku === sku)
  const chosenSoldOut = Boolean(chosen && soldOut.includes(chosen.sku))

  // The page is cached, so live stock is checked once it loads. If the first pack has
  // run out, move the selection to one that can still be bought.
  useEffect(() => {
    let cancelled = false
    getSoldOutSkusAction(variants.map((v) => v.sku)).then((skus) => {
      if (cancelled || !skus.length) return
      setSoldOut(skus)
      setSku((current) => (current && skus.includes(current) ? variants.find((v) => !skus.includes(v.sku))?.sku ?? current : current))
    }).catch(() => {})
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Check once per product; variants come from the cached page.
  }, [product.id])
  return <div className="grid items-start gap-10 pb-16 pt-3 md:grid-cols-2 lg:gap-20 lg:pb-24">
    <div>
      <div className="relative aspect-4/5 overflow-hidden rounded-card bg-parchment">
        <ProductVisual product={{ image: chosen?.image ?? product.image }} sizes="(min-width: 768px) 50vw, 100vw" />
        {product.badge && <span className="absolute left-5 top-5 border border-white/40 bg-navy-ink/80 px-4 py-2 text-xs uppercase tracking-[0.18em] text-white">{product.badge}</span>}
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-navy-ink/80 to-transparent px-7 pb-7 pt-20 text-white"><span className="text-xs uppercase tracking-[0.25em] text-gold-light">Sanjay Double Kohlu Brand</span><p className="mt-2 font-display text-3xl italic">A tradition of care.</p></div>
      </div>

    </div>
    <div className="lg:pt-5">
      <p className="text-xs uppercase tracking-[0.22em] text-gold-ink">The considered collection</p>
      <h1 className="mt-4 font-display text-5xl leading-[1.05] text-navy lg:text-6xl">{product.name}</h1>
      {product.hindiName && <p lang="hi" className="mt-4 text-lg text-muted">{product.hindiName}</p>}
      {product.note && <p className="mt-6 max-w-lg text-base font-light leading-relaxed text-muted">{product.note}</p>}
      <div aria-live="polite" aria-atomic="true" className="my-7 border-y border-line py-6">
        {chosen ? <><p className="flex flex-wrap items-baseline gap-3"><span className="font-display text-4xl text-navy">{formatINR(chosen.price)}</span><span className="text-sm text-muted">/ {chosen.label}</span></p>{chosen.caption && <p className="mt-2 text-xs text-muted">{chosen.caption}</p>}</> : <p className="text-lg text-muted">Currently unavailable</p>}
      </div>
      {variants.length > 0 && <fieldset><legend className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-navy">Choose your pack</legend><div className="grid grid-cols-2 gap-3">
        {variants.map((v) => <button key={v.sku} type="button" aria-pressed={sku === v.sku} onClick={() => setSku(v.sku)} className={cn('min-h-20 cursor-pointer border p-4 text-left transition-colors',sku === v.sku ? 'border-navy bg-navy text-white' : 'border-line bg-surface text-navy hover:border-navy')}><span className="flex items-center justify-between gap-2 text-sm">{v.label}{sku === v.sku && <Check aria-hidden className="size-4 shrink-0" />}</span><span className="mt-2 block text-sm">{formatINR(v.price)}{soldOut.includes(v.sku) && <span className={cn('ml-2 text-xs uppercase tracking-[0.14em]', sku === v.sku ? 'text-gold-light' : 'text-crimson')}>Sold out</span>}</span></button>)}
      </div></fieldset>}
      {chosen && <div className="mt-7">
        <p id="quantity-label" className="mb-3 text-xs uppercase tracking-[0.16em] text-navy">Quantity</p>
        <div className="flex flex-wrap items-center gap-4">
          <div role="group" aria-labelledby="quantity-label" className="flex h-12 items-center border border-line bg-surface">
            <button type="button" aria-label="Decrease quantity" disabled={quantity === 1} onClick={() => setQuantity((n) => n - 1)} className="grid size-11 cursor-pointer place-items-center text-navy disabled:cursor-default disabled:opacity-30"><Minus aria-hidden className="size-4" /></button>
            <output aria-live="polite" className="min-w-8 text-center text-sm text-navy">{quantity}</output>
            <button type="button" aria-label="Increase quantity" disabled={quantity === 99} onClick={() => setQuantity((n) => n + 1)} className="grid size-11 cursor-pointer place-items-center text-navy disabled:cursor-default disabled:opacity-30"><Plus aria-hidden className="size-4" /></button>
          </div>
          <p className="text-sm text-muted">Subtotal <span className="ml-2 font-medium text-navy">{formatINR(chosen.price * quantity)}</span></p>
        </div>
        {chosenSoldOut
          ? <button type="button" disabled className="mt-5 flex h-13 w-full items-center justify-center rounded-btn border border-line bg-parchment text-label font-medium uppercase tracking-[0.2em] text-muted">Sold out</button>
          : <AddToCartButton key={`${chosen.sku}-${quantity}`} sku={chosen.sku} quantity={quantity} productName={`${product.name}, ${chosen.label}`} className="mt-5 h-13 cursor-pointer" />}
        <p className="mt-3 text-xs leading-relaxed text-muted">Secure payment with UPI, cards, net banking or wallets via Razorpay.</p>
        <PincodeChecker className="mt-6" productSlug={product.slug} productName={product.name} />
      </div>}
      <div className="mt-9 border-t border-line">
        <details open className="border-b border-line py-4"><summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-navy">Product details</summary><dl className="space-y-3 pb-3 pt-2 text-sm"><div className="flex justify-between gap-5"><dt className="text-muted">Product</dt><dd className="text-right text-navy">{product.name}</dd></div>{chosen && <><div className="flex justify-between gap-5"><dt className="text-muted">Selected pack</dt><dd className="text-navy">{chosen.label}</dd></div><div className="flex justify-between gap-5"><dt className="text-muted">SKU</dt><dd className="break-all text-right text-navy">{chosen.sku}</dd></div></>}</dl></details>
        <details className="border-b border-line py-4"><summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-navy">Choosing your pack</summary><p className="pb-3 pt-2 text-sm leading-relaxed text-muted">Each pack has its own listed price. Compare the labels above before choosing. Weight and volume are different measures; use the selected pack label as your reference.</p></details>
        <details className="border-b border-line py-4"><summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-navy">Use & storage</summary><p className="pb-3 pt-2 text-sm leading-relaxed text-muted">Check the product label for intended use, ingredients, storage instructions and best-before information.</p></details>
      </div>
      {collections.length > 0 && <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">{collections.map((c) => <Link key={c.id} href={`/collections/${c.slug}`} className="inline-flex min-h-11 items-center gap-2 text-xs text-gold-ink underline-offset-4 hover:underline">{c.title}<ArrowUpRight aria-hidden className="size-3" /></Link>)}</div>}
    </div>
  </div>
}
