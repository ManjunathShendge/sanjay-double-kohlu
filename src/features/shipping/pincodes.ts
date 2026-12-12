// Pincode delivery rules, shared by the Studio validation, the product page check and checkout.

/** An inclusive pincode range. A single pincode is a range of one. */
export type PincodeRange = readonly [start: number, end: number]

export interface DeliveryZone {
  /** The zone's Studio document id, which products reference to limit where they go. */
  id: string
  name: string
  ranges: PincodeRange[]
  /** Days until delivery, used for the expected delivery date. */
  days: number | null
  /** Shown to the customer, for example "2–4 days". */
  estimate: string | null
}

export interface DeliveryRules {
  /** "everywhere": all of India except blocked pincodes. "listed": only pincodes in a zone. */
  coverage: 'everywhere' | 'listed'
  zones: DeliveryZone[]
  blocked: PincodeRange[]
  /** Days and wording used when delivering everywhere and the pincode is in no zone. */
  defaultDays: number | null
  defaultEstimate: string | null
  unavailableMessage: string | null
}

export type PincodeCheck =
  | { status: 'invalid'; message: string }
  | {
      status: 'unavailable'
      pincode: string
      message: string
      /** "product": the store delivers here, but not this product. */
      reason: 'area' | 'product'
      /** WhatsApp number (digits only) for asking about delivery, when the store has one. */
      whatsapp?: string | null
    }
  | { status: 'available'; pincode: string; zone: string | null; days: number | null; estimate: string | null }

/** Used when no delivery areas are set up yet, so the store keeps selling everywhere. */
export const DELIVER_EVERYWHERE: DeliveryRules = {
  coverage: 'everywhere',
  zones: [],
  blocked: [],
  defaultDays: null,
  defaultEstimate: null,
  unavailableMessage: null,
}

export const DEFAULT_UNAVAILABLE_MESSAGE = 'Sorry, we do not deliver to this pincode yet.'

/** Customer wording for a delivery time: the zone's own text, else "Same day" or "N days". */
export function describeEstimate(days: number | null, estimate: string | null): string | null {
  if (estimate) return estimate
  if (days === null) return null
  return days === 0 ? 'Same day' : `${days} ${days === 1 ? 'day' : 'days'}`
}

const PINCODE = /^[1-9]\d{5}$/

/** Strips spaces so "411 001" is accepted. Returns null unless it is a valid Indian pincode. */
export function normalizePincode(input: string): string | null {
  const compact = input.replace(/\s/g, '')
  return PINCODE.test(compact) ? compact : null
}

/**
 * Reads a list pasted by an admin: pincodes or ranges ("411001-411062") separated
 * by commas, spaces or new lines. Unreadable entries are returned so they can be flagged.
 */
export function parsePincodeList(text: string | null | undefined): { ranges: PincodeRange[]; invalid: string[] } {
  const ranges: PincodeRange[] = []
  const invalid: string[] = []
  // Allow spaces around the range dash, then split on any separator.
  const tokens = (text ?? '').replace(/\s*[-–]\s*/g, '-').split(/[\s,;]+/).filter(Boolean)
  for (const token of tokens) {
    const [from, to = from, extra] = token.split('-')
    const start = normalizePincode(from)
    const end = normalizePincode(to)
    if (extra !== undefined || !start || !end || Number(start) > Number(end)) invalid.push(token)
    else ranges.push([Number(start), Number(end)])
  }
  return { ranges, invalid }
}

const inRanges = (value: number, ranges: readonly PincodeRange[]) => ranges.some(([start, end]) => value >= start && value <= end)

/**
 * Checks a pincode against the store's delivery areas and, when given, the zones a
 * product is limited to. A product with no zones goes wherever the store delivers.
 */
export function checkPincode(rules: DeliveryRules, input: string, productZoneIds: readonly string[] = []): PincodeCheck {
  const pincode = normalizePincode(input)
  if (!pincode) return { status: 'invalid', message: 'Enter a valid 6-digit pincode.' }
  const value = Number(pincode)
  const unavailable = { status: 'unavailable', pincode, reason: 'area', message: rules.unavailableMessage || DEFAULT_UNAVAILABLE_MESSAGE } as const
  // Blocked pincodes win over every zone.
  if (inRanges(value, rules.blocked)) return unavailable
  const zone = rules.zones.find((candidate) => inRanges(value, candidate.ranges))
  if (productZoneIds.length) {
    const productZone = rules.zones.find((candidate) => productZoneIds.includes(candidate.id) && inRanges(value, candidate.ranges))
    if (productZone) return available(pincode, productZone.name, productZone.days, productZone.estimate)
    // Tell the shopper whether the store reaches them at all, or only not with this product.
    if (zone || rules.coverage === 'everywhere') return { ...unavailable, reason: 'product', message: `This product is not delivered to ${pincode} yet.` }
    return unavailable
  }
  if (zone) return available(pincode, zone.name, zone.days ?? rules.defaultDays, zone.estimate ?? (zone.days === null ? rules.defaultEstimate : null))
  if (rules.coverage === 'everywhere') return available(pincode, null, rules.defaultDays, rules.defaultEstimate)
  return unavailable
}

function available(pincode: string, zone: string | null, days: number | null, estimate: string | null): PincodeCheck {
  return { status: 'available', pincode, zone, days, estimate: describeEstimate(days, estimate) }
}
