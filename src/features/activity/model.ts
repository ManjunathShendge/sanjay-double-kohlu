// Activity log categories and labels, shared by the recorder, the Logs screen and tests.

export const ACTIVITY_CATEGORIES = [
  'auth', 'security', 'account', 'cart', 'order', 'payment', 'delivery', 'stock', 'offer', 'content', 'enquiry', 'review', 'admin',
] as const
export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number]

export const CATEGORY_LABEL: Record<ActivityCategory, string> = {
  auth: 'Sign-ins',
  security: 'Security',
  account: 'Accounts',
  cart: 'Carts',
  order: 'Orders',
  payment: 'Payments',
  delivery: 'Delivery',
  stock: 'Stock',
  offer: 'Offers',
  content: 'Content',
  enquiry: 'Enquiries',
  review: 'Reviews',
  admin: 'Admin',
}

export const ACTOR_TYPES = ['admin', 'customer', 'guest', 'system'] as const
export type ActorType = (typeof ACTOR_TYPES)[number]

export const ACTOR_LABEL: Record<ActorType, string> = { admin: 'Staff', customer: 'Customer', guest: 'Visitor', system: 'System' }

export function isActivityCategory(value: unknown): value is ActivityCategory {
  return typeof value === 'string' && (ACTIVITY_CATEGORIES as readonly string[]).includes(value)
}

export function isActorType(value: unknown): value is ActorType {
  return typeof value === 'string' && (ACTOR_TYPES as readonly string[]).includes(value)
}

export interface ActivityFilters {
  category: ActivityCategory | null
  actor: ActorType | null
  /** Email, order number, SKU or words in the summary. */
  query: string
  /** YYYY-MM-DD, India time, inclusive. */
  from: string | null
  to: string | null
  page: number
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/

/** Reads the Logs screen's URL parameters, ignoring anything malformed. */
export function parseActivityFilters(params: Record<string, string | string[] | undefined>): ActivityFilters {
  const one = (key: string) => (typeof params[key] === 'string' ? (params[key] as string) : '')
  const date = (key: string) => (isoDate.test(one(key)) ? one(key) : null)
  return {
    category: isActivityCategory(one('category')) ? (one('category') as ActivityCategory) : null,
    actor: isActorType(one('actor')) ? (one('actor') as ActorType) : null,
    query: one('q').trim().slice(0, 120),
    from: date('from'),
    to: date('to'),
    page: Math.max(1, Math.min(10_000, Number.parseInt(one('page'), 10) || 1)),
  }
}

/** The first address in X-Forwarded-For style headers, trimmed to a sane length. */
export function clientIp(values: Array<string | null | undefined>): string | null {
  for (const value of values) {
    const first = value?.split(',')[0]?.trim()
    if (first && first.length <= 64) return first
  }
  return null
}
