const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

/** Formats rupees for display, e.g. 1199 → "₹1,199". */
export function formatINR(amount: number) {
  return inr.format(amount)
}

/** Formats catalog money safely from integer paise. */
export function formatINRMinor(amountMinor: number) {
  return formatINR(amountMinor / 100)
}

/** Whole-number discount from MRP, e.g. (649, 749) → 13. */
export function discountPercent(price: number, mrp: number) {
  if (mrp <= 0 || price >= mrp) return 0
  return Math.round(((mrp - price) / mrp) * 100)
}

/** Joins class names, skipping empty values. */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}
