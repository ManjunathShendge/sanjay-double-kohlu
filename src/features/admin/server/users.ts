import 'server-only'

import { getDatabase } from '@/lib/database/postgres'
import type { FulfilmentStatus, OrderStatus } from '@/features/orders/model'

import { isAdminEmail } from './auth'

export const USER_PAGE_SIZE = 40
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface AdminUserRow {
  id: string
  email: string | null
  name: string | null
  provider: string
  confirmed: boolean
  isStaff: boolean
  createdAt: Date
  lastSignInAt: Date | null
  paidOrders: number
  spentMinor: number
}

type UserRow = {
  id: string; email: string | null; name: string | null; provider: string | null; confirmed: boolean
  created_at: Date; last_sign_in_at: Date | null; paid_orders: string; spent_minor: string
}

const toUser = (row: UserRow): AdminUserRow => ({
  id: row.id, email: row.email, name: row.name, provider: row.provider ?? 'email', confirmed: row.confirmed,
  isStaff: isAdminEmail(row.email), createdAt: row.created_at, lastSignInAt: row.last_sign_in_at,
  paidOrders: Number(row.paid_orders), spentMinor: Number(row.spent_minor),
})

/** Customer accounts with their paid orders and spend, newest first. */
export async function listUsers({ query, page }: { query: string; page: number }) {
  const sql = getDatabase()
  const search = query.trim().slice(0, 80)
  const like = `%${search.replace(/[\\%_]/g, (match) => `\\${match}`)}%`
  const rows = await sql<UserRow[]>`
    SELECT u.id, u.email, u.raw_user_meta_data->>'full_name' AS name, u.raw_app_meta_data->>'provider' AS provider,
      u.email_confirmed_at IS NOT NULL AS confirmed, u.created_at, u.last_sign_in_at,
      count(o.id) FILTER (WHERE o.status = 'paid') AS paid_orders,
      COALESCE(sum(o.total_minor) FILTER (WHERE o.status = 'paid'), 0) AS spent_minor
    FROM auth.users u
    LEFT JOIN commerce_orders o ON o.customer_id = u.id
    WHERE u.deleted_at IS NULL
      ${search ? sql`AND (u.email ILIKE ${like} OR u.raw_user_meta_data->>'full_name' ILIKE ${like} OR u.phone ILIKE ${like})` : sql``}
    GROUP BY u.id
    ORDER BY u.created_at DESC
    LIMIT ${USER_PAGE_SIZE + 1} OFFSET ${(Math.max(1, page) - 1) * USER_PAGE_SIZE}`
  return { users: rows.slice(0, USER_PAGE_SIZE).map(toUser), hasMore: rows.length > USER_PAGE_SIZE }
}

/** Totals for the header tiles. */
export async function getUserSummary() {
  const [row] = await getDatabase()<{ total: string; week: string; active: string; buyers: string }[]>`
    SELECT count(*) AS total,
      count(*) FILTER (WHERE created_at >= now() - interval '7 days') AS week,
      count(*) FILTER (WHERE last_sign_in_at >= now() - interval '30 days') AS active,
      (SELECT count(DISTINCT customer_id) FROM commerce_orders WHERE status = 'paid' AND customer_id IS NOT NULL) AS buyers
    FROM auth.users WHERE deleted_at IS NULL`
  return { total: Number(row.total), newThisWeek: Number(row.week), activeMonth: Number(row.active), buyers: Number(row.buyers) }
}

export interface AdminUserDetails extends AdminUserRow {
  phone: string | null
  marketingConsent: boolean
  addresses: Array<{ fullName?: string; phone?: string; addressLine1?: string; addressLine2?: string; city?: string; state?: string; postalCode?: string; isDefault?: boolean }>
  wishlistCount: number
  reviewCount: number
  orders: Array<{ orderNumber: string; status: OrderStatus; fulfilment: FulfilmentStatus; totalMinor: number; createdAt: Date }>
}

export async function getUser(id: unknown): Promise<AdminUserDetails | null> {
  if (typeof id !== 'string' || !uuid.test(id)) return null
  const sql = getDatabase()
  const [row] = await sql<(UserRow & { phone: string | null; marketing_consent: boolean | null; addresses: AdminUserDetails['addresses'] | null; wishlist_count: number | null; review_count: string })[]>`
    SELECT u.id, u.email, u.raw_user_meta_data->>'full_name' AS name, u.raw_app_meta_data->>'provider' AS provider,
      u.email_confirmed_at IS NOT NULL AS confirmed, u.created_at, u.last_sign_in_at, u.phone,
      p.marketing_consent, p.addresses, jsonb_array_length(p.wishlist) AS wishlist_count,
      (SELECT count(*) FROM commerce_customer_reviews r WHERE r.customer_id = u.id) AS review_count,
      (SELECT count(*) FROM commerce_orders o WHERE o.customer_id = u.id AND o.status = 'paid') AS paid_orders,
      (SELECT COALESCE(sum(total_minor), 0) FROM commerce_orders o WHERE o.customer_id = u.id AND o.status = 'paid') AS spent_minor
    FROM auth.users u
    LEFT JOIN commerce_customer_profiles p ON p.customer_id = u.id
    WHERE u.id = ${id}`
  if (!row) return null
  const orders = await sql<{ order_number: string; status: OrderStatus; fulfilment_status: FulfilmentStatus; total_minor: string; created_at: Date }[]>`
    SELECT order_number, status, fulfilment_status, total_minor, created_at FROM commerce_orders
    WHERE customer_id = ${id} ORDER BY created_at DESC LIMIT 50`
  return {
    ...toUser(row),
    phone: row.phone,
    marketingConsent: Boolean(row.marketing_consent),
    addresses: Array.isArray(row.addresses) ? row.addresses : [],
    wishlistCount: row.wishlist_count ?? 0,
    reviewCount: Number(row.review_count),
    orders: orders.map((order) => ({ orderNumber: order.order_number, status: order.status, fulfilment: order.fulfilment_status, totalMinor: Number(order.total_minor), createdAt: order.created_at })),
  }
}
