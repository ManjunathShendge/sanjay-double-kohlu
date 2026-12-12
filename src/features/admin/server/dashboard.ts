import 'server-only'

import { getStorefrontCatalog } from '@/features/catalog/server/storefront'
import type { FulfilmentStatus, OrderStatus } from '@/features/orders/model'
import { getDatabase } from '@/lib/database/postgres'

import { LOW_STOCK } from '../model'

export const DASHBOARD_RANGES = { '7d': 7, '30d': 30, '90d': 90 } as const
export type DashboardRange = keyof typeof DASHBOARD_RANGES

export function dashboardRange(value: unknown): DashboardRange {
  return typeof value === 'string' && value in DASHBOARD_RANGES ? (value as DashboardRange) : '30d'
}

/** A figure for the chosen period and the same-length period just before it. */
export interface Compared {
  current: number
  previous: number
}

export interface DashboardData {
  range: DashboardRange
  days: number
  revenue: Compared
  orders: Compared
  customers: Compared
  averageOrder: Compared
  /** One point per day (India time), oldest first. */
  daily: Array<{ date: string; revenueMinor: number; orders: number }>
  /** Paid orders placed in the period, by where they are in packing and delivery. */
  fulfilment: Record<FulfilmentStatus, number>
  awaitingPayment: number
  needsReview: number
  toPackNow: number
  products: Array<{ name: string; revenueMinor: number; units: number }>
  packs: Array<{ sku: string; name: string; pack: string; revenueMinor: number; units: number; image: string | null }>
  stock: { tracked: number; untracked: number; low: number; out: number; rows: Array<{ sku: string; name: string; pack: string; available: number; image: string | null }> }
  customerMix: { newCustomers: Compared; returning: Compared; repeatRate: number }
  carts: { started: Compared; converted: Compared; abandoned: Compared }
  recent: Array<{ orderNumber: string; fullName: string; createdAt: Date; totalMinor: number; status: OrderStatus; fulfilment: FulfilmentStatus; needsReview: boolean }>
}

/** What the single dashboard query returns, as JSON. */
interface Raw {
  t: { revenue: number; orders: number; customers: number; p_revenue: number; p_orders: number; p_customers: number; awaiting: number; review: number; to_pack: number }
  daily: Array<{ day: string; revenue: number; orders: number }>
  fulfilment: Array<{ status: FulfilmentStatus; count: number }> | null
  products: Array<{ name: string; revenue: number; units: number }> | null
  packs: Array<{ sku: string; name: string; pack: string; revenue: number; units: number }> | null
  c: { new_now: number; new_prev: number; ret_now: number; ret_prev: number; repeat_rate: number | null }
  k: { started: number; p_started: number; converted: number; p_converted: number; abandoned: number; p_abandoned: number }
  recent: Array<{ order_number: string; full_name: string; created_at: string; total_minor: number; status: OrderStatus; fulfilment_status: FulfilmentStatus; needs_review: boolean }> | null
  stock: Array<{ sku: string; available: number }> | null
}

/**
 * Everything the overview shows, for the last `days` days in India time (today included),
 * compared with the `days` before that. Revenue counts paid orders only, by payment time.
 *
 * It is one SQL statement, so the page costs a single round trip to the database.
 */
export async function getDashboard(range: DashboardRange): Promise<DashboardData> {
  const days = DASHBOARD_RANGES[range]
  const [[{ data: raw }], catalog] = await Promise.all([
    getDatabase()<{ data: Raw }[]>`
      WITH b AS (
        -- Midnight India time at the start of this period and of the one before it.
        SELECT
          (date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') - make_interval(days => ${days - 1})) AT TIME ZONE 'Asia/Kolkata' AS start_at,
          (date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') - make_interval(days => ${days * 2 - 1})) AT TIME ZONE 'Asia/Kolkata' AS prev_at
      ),
      paid AS (SELECT o.* FROM commerce_orders o, b WHERE o.status = 'paid' AND o.paid_at >= b.start_at),
      sold AS (SELECT i.* FROM commerce_order_items i JOIN paid ON paid.id = i.order_id),
      -- A customer is an email with a paid order; "new" means their first one is in the period.
      buyers AS (
        SELECT min(paid_at) AS first_paid, count(*) AS orders,
          bool_or(paid_at >= b.start_at) AS bought_now,
          bool_or(paid_at >= b.prev_at AND paid_at < b.start_at) AS bought_prev
        FROM commerce_orders, b WHERE status = 'paid' GROUP BY lower(email)
      ),
      -- Carts count once they hold an item. Abandoned: not ordered and untouched for a day.
      carts AS (
        SELECT c.* FROM commerce_carts c
        WHERE EXISTS (SELECT 1 FROM commerce_cart_items i WHERE i.cart_id = c.id)
      )
      SELECT json_build_object(
        't', (SELECT json_build_object(
          'revenue', COALESCE(sum(total_minor) FILTER (WHERE status = 'paid' AND paid_at >= b.start_at), 0),
          'orders', count(*) FILTER (WHERE status = 'paid' AND paid_at >= b.start_at),
          'customers', count(DISTINCT lower(email)) FILTER (WHERE status = 'paid' AND paid_at >= b.start_at),
          'p_revenue', COALESCE(sum(total_minor) FILTER (WHERE status = 'paid' AND paid_at >= b.prev_at AND paid_at < b.start_at), 0),
          'p_orders', count(*) FILTER (WHERE status = 'paid' AND paid_at >= b.prev_at AND paid_at < b.start_at),
          'p_customers', count(DISTINCT lower(email)) FILTER (WHERE status = 'paid' AND paid_at >= b.prev_at AND paid_at < b.start_at),
          'awaiting', count(*) FILTER (WHERE status = 'pending_payment'),
          'review', count(*) FILTER (WHERE needs_review),
          'to_pack', count(*) FILTER (WHERE status = 'paid' AND fulfilment_status = 'ordered'))
          FROM commerce_orders, b),
        -- Group the period's orders by day once, then fill in the empty days.
        'daily', (SELECT json_agg(json_build_object('day', to_char(d.day, 'YYYY-MM-DD'),
            'revenue', COALESCE(s.revenue, 0), 'orders', COALESCE(s.orders, 0)) ORDER BY d.day)
          FROM generate_series((SELECT start_at FROM b) AT TIME ZONE 'Asia/Kolkata', now() AT TIME ZONE 'Asia/Kolkata', interval '1 day') AS d(day)
          LEFT JOIN (
            SELECT (paid_at AT TIME ZONE 'Asia/Kolkata')::date AS day, sum(total_minor) AS revenue, count(*) AS orders
            FROM paid GROUP BY 1
          ) s ON s.day = d.day::date),
        'fulfilment', (SELECT json_agg(json_build_object('status', fulfilment_status, 'count', n))
          FROM (SELECT fulfilment_status, count(*) AS n FROM paid GROUP BY fulfilment_status) f),
        'products', (SELECT json_agg(p ORDER BY p.revenue DESC) FROM (
          SELECT product_name AS name, sum(line_total_minor) AS revenue, sum(quantity) AS units
          FROM sold GROUP BY product_name ORDER BY revenue DESC LIMIT 5) p),
        'packs', (SELECT json_agg(p ORDER BY p.units DESC, p.revenue DESC) FROM (
          SELECT sku, min(product_name) AS name, min(variant_label) AS pack, sum(line_total_minor) AS revenue, sum(quantity) AS units
          FROM sold GROUP BY sku ORDER BY units DESC, revenue DESC LIMIT 5) p),
        'c', (SELECT json_build_object(
          'new_now', count(*) FILTER (WHERE first_paid >= b.start_at),
          'new_prev', count(*) FILTER (WHERE first_paid >= b.prev_at AND first_paid < b.start_at),
          'ret_now', count(*) FILTER (WHERE bought_now AND first_paid < b.start_at),
          'ret_prev', count(*) FILTER (WHERE bought_prev AND first_paid < b.prev_at),
          'repeat_rate', round(100.0 * count(*) FILTER (WHERE orders > 1) / NULLIF(count(*), 0), 1))
          FROM buyers, b),
        'k', (SELECT json_build_object(
          'started', count(*) FILTER (WHERE created_at >= b.start_at),
          'p_started', count(*) FILTER (WHERE created_at >= b.prev_at AND created_at < b.start_at),
          'converted', count(*) FILTER (WHERE created_at >= b.start_at AND status = 'converted'),
          'p_converted', count(*) FILTER (WHERE created_at >= b.prev_at AND created_at < b.start_at AND status = 'converted'),
          'abandoned', count(*) FILTER (WHERE created_at >= b.start_at AND status <> 'converted' AND updated_at < now() - interval '1 day'),
          'p_abandoned', count(*) FILTER (WHERE created_at >= b.prev_at AND created_at < b.start_at AND status <> 'converted' AND updated_at < now() - interval '1 day'))
          FROM carts, b),
        'recent', (SELECT json_agg(r ORDER BY r.created_at DESC) FROM (
          SELECT order_number, full_name, created_at, total_minor, status, fulfilment_status, needs_review
          FROM commerce_orders ORDER BY created_at DESC LIMIT 6) r),
        'stock', (SELECT json_agg(json_build_object('sku', sku, 'available', GREATEST(0, quantity_available - quantity_reserved)))
          FROM commerce_inventory)
      ) AS data
      FROM b`,
    getStorefrontCatalog(),
  ])

  // Stock: every visible pack in the catalog, joined with its count (if it has one).
  const counted = new Map((raw.stock ?? []).map((row) => [row.sku, row.available]))
  const visible = catalog.products.flatMap((product) => product.variants
    .filter((variant) => variant.active)
    .map((variant) => ({
      sku: variant.sku,
      name: product.name,
      pack: variant.label,
      image: (variant.image ?? product.image)?.src ?? null,
      available: counted.get(variant.sku),
    })))
  const tracked = visible.flatMap((row) => row.available === undefined ? [] : [{ ...row, available: row.available }])
  const images = new Map(visible.map((row) => [row.sku, row.image]))

  const { t, c, k } = raw
  const fulfilment: Record<FulfilmentStatus, number> = { ordered: 0, packing: 0, packed: 0, out_for_delivery: 0, delivered: 0 }
  for (const row of raw.fulfilment ?? []) fulfilment[row.status] = row.count

  return {
    range,
    days,
    revenue: { current: t.revenue, previous: t.p_revenue },
    orders: { current: t.orders, previous: t.p_orders },
    customers: { current: t.customers, previous: t.p_customers },
    averageOrder: {
      current: t.orders ? Math.round(t.revenue / t.orders) : 0,
      previous: t.p_orders ? Math.round(t.p_revenue / t.p_orders) : 0,
    },
    daily: raw.daily.map((row) => ({ date: row.day, revenueMinor: row.revenue, orders: row.orders })),
    fulfilment,
    awaitingPayment: t.awaiting,
    needsReview: t.review,
    toPackNow: t.to_pack,
    products: (raw.products ?? []).map((row) => ({ name: row.name, revenueMinor: row.revenue, units: row.units })),
    packs: (raw.packs ?? []).map((row) => ({ sku: row.sku, name: row.name, pack: row.pack, revenueMinor: row.revenue, units: row.units, image: images.get(row.sku) ?? null })),
    stock: {
      tracked: tracked.length,
      untracked: visible.length - tracked.length,
      low: tracked.filter((row) => row.available > 0 && row.available <= LOW_STOCK).length,
      out: tracked.filter((row) => row.available === 0).length,
      rows: tracked.sort((a, b) => a.available - b.available || a.name.localeCompare(b.name)).slice(0, 5),
    },
    customerMix: {
      newCustomers: { current: c.new_now, previous: c.new_prev },
      returning: { current: c.ret_now, previous: c.ret_prev },
      repeatRate: c.repeat_rate ?? 0,
    },
    carts: {
      started: { current: k.started, previous: k.p_started },
      converted: { current: k.converted, previous: k.p_converted },
      abandoned: { current: k.abandoned, previous: k.p_abandoned },
    },
    recent: (raw.recent ?? []).map((row) => ({
      orderNumber: row.order_number,
      fullName: row.full_name,
      createdAt: new Date(row.created_at),
      totalMinor: row.total_minor,
      status: row.status,
      fulfilment: row.fulfilment_status,
      needsReview: row.needs_review,
    })),
  }
}
