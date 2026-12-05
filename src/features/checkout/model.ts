export interface CheckoutCustomer {
  fullName: string
  email: string
  phone: string
  addressLine1: string
  addressLine2: string
  city: string
  state: string
  postalCode: string
  country: string
  deliveryNote: string
}

export type CheckoutErrors = Partial<Record<keyof CheckoutCustomer, string>>

export const EMPTY_CUSTOMER: CheckoutCustomer = {
  fullName: '',
  email: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  deliveryNote: '',
}

const MAX_LENGTH: Record<keyof CheckoutCustomer, number> = {
  fullName: 120,
  email: 254,
  phone: 20,
  addressLine1: 200,
  addressLine2: 200,
  city: 100,
  state: 100,
  postalCode: 12,
  country: 60,
  deliveryNote: 500,
}

/** Cart lines sent from the browser, checked and sorted by SKU. Null when anything is off. */
export function parseLines(input: unknown) {
  if (!Array.isArray(input) || !input.length || input.length > 50) return null
  const lines: Array<{ sku: string; quantity: number }> = []
  for (const line of input) {
    const sku = (line as { sku?: unknown })?.sku
    const quantity = (line as { quantity?: unknown })?.quantity
    if (typeof sku !== 'string' || !sku || sku.length > 191) return null
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return null
    if (lines.some((existing) => existing.sku === sku)) return null
    lines.push({ sku, quantity })
  }
  return lines.sort((a, b) => a.sku.localeCompare(b.sku))
}

/** Trims every field and drops anything that is not a known string field. */
export function normalizeCustomer(input: unknown): CheckoutCustomer {
  const source = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const result = { ...EMPTY_CUSTOMER }
  for (const key of Object.keys(EMPTY_CUSTOMER) as Array<keyof CheckoutCustomer>) {
    const value = source[key]
    result[key] = typeof value === 'string' ? value.trim() : ''
  }
  return result
}

/** Shared by the checkout form and the server; the server result is authoritative. */
export function validateCustomer(values: CheckoutCustomer): CheckoutErrors {
  const next: CheckoutErrors = {}
  if (!values.fullName) next.fullName = 'Enter your full name.'
  if (!values.email) next.email = 'Enter your email address.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) next.email = 'Enter a valid email address.'
  if (!values.phone) next.phone = 'Enter your phone number.'
  else {
    const digits = values.phone.replace(/\D/g, '')
    if (digits.length < 7 || digits.length > 15) next.phone = 'Enter a valid phone number.'
  }
  if (!values.addressLine1) next.addressLine1 = 'Enter your address.'
  if (!values.city) next.city = 'Enter your city.'
  if (!values.state) next.state = 'Enter your state or region.'
  if (!values.postalCode) next.postalCode = 'Enter your pincode.'
  else if (values.country.toLowerCase() === 'india' && !/^\d{6}$/.test(values.postalCode)) next.postalCode = 'Enter a valid 6-digit pincode.'
  if (!values.country) next.country = 'Enter your country.'
  for (const key of Object.keys(MAX_LENGTH) as Array<keyof CheckoutCustomer>) {
    if (!next[key] && values[key].length > MAX_LENGTH[key]) next[key] = `Keep this under ${MAX_LENGTH[key]} characters.`
  }
  return next
}
