import 'server-only'

import { defineQuery } from 'next-sanity'

import { getStorefrontSettings } from '@/features/content/server/queries'
import { cachedSanity, publishedFetchOptions } from '@/sanity/lib/live'

import { checkPincode, DELIVER_EVERYWHERE, parsePincodeList, type DeliveryRules, type PincodeCheck } from '../pincodes'

export const DELIVERY_SETTINGS_QUERY = defineQuery(`{
  "settings": *[_type == "deliverySettings" && _id == "deliverySettings"][0] {
    coverage, blockedPincodes, defaultDays, defaultEstimate, unavailableMessage
  },
  "zones": *[_type == "deliveryZone"] | order(name asc) { _id, name, pincodes, days, estimate },
  "products": *[_type == "product" && count(deliveryZones) > 0] { "slug": slug.current, "zones": deliveryZones[]._ref }
}`)

interface DeliveryData {
  rules: DeliveryRules
  /** Zone ids per product slug, only for products limited to some zones. */
  productZones: Map<string, string[]>
}

/** The published delivery areas. Until an admin publishes any, every pincode is served. */
async function getDeliveryData(): Promise<DeliveryData> {
  const { data } = await cachedSanity({ query: DELIVERY_SETTINGS_QUERY, ...publishedFetchOptions })
  const productZones = new Map((data.products ?? []).flatMap((product) => product.slug && product.zones?.length ? [[product.slug, product.zones] as const] : []))
  if (!data.settings && !data.zones.length) return { rules: DELIVER_EVERYWHERE, productZones }
  const settings = data.settings
  return {
    rules: {
      // Zones published without the settings document mean "only these pincodes".
      coverage: settings?.coverage === 'everywhere' ? 'everywhere' : 'listed',
      zones: data.zones.map((zone) => ({
        id: zone._id,
        name: zone.name?.trim() || 'Delivery zone',
        ranges: parsePincodeList(zone.pincodes).ranges,
        days: typeof zone.days === 'number' ? zone.days : null,
        estimate: zone.estimate?.trim() || null,
      })),
      blocked: parsePincodeList(settings?.blockedPincodes).ranges,
      defaultDays: typeof settings?.defaultDays === 'number' ? settings.defaultDays : null,
      defaultEstimate: settings?.defaultEstimate?.trim() || null,
      unavailableMessage: settings?.unavailableMessage?.trim() || null,
    },
    productZones,
  }
}

export async function getDeliveryRules(): Promise<DeliveryRules> {
  return (await getDeliveryData()).rules
}

/** Digits-only WhatsApp number from Site settings, with India's code added to 10-digit numbers. */
async function whatsappNumber(): Promise<string | null> {
  try {
    const digits = (await getStorefrontSettings()).whatsappNumber?.replace(/\D/g, '') ?? ''
    if (digits.length === 10) return `91${digits}`
    return digits.length >= 11 && digits.length <= 15 ? digits : null
  } catch {
    return null
  }
}

/** Whether the store delivers to a pincode, and, given a product slug, whether that product does. */
export async function checkDelivery(pincode: string, productSlug?: string | null): Promise<PincodeCheck> {
  const { rules, productZones } = await getDeliveryData()
  const result = checkPincode(rules, pincode, productSlug ? productZones.get(productSlug) : undefined)
  return result.status === 'unavailable' ? { ...result, whatsapp: await whatsappNumber() } : result
}

/**
 * Checks a whole cart against one pincode. Returns the first product that cannot be
 * delivered there, or the delivery days that apply: the longest of all items.
 */
export async function checkCartDelivery(
  pincode: string,
  products: ReadonlyArray<{ slug: string; name: string }>,
): Promise<{ ok: true; days: number | null; estimate: string | null } | { ok: false; message: string; productName: string | null }> {
  const { rules, productZones } = await getDeliveryData()
  const store = checkPincode(rules, pincode)
  if (store.status !== 'available') return { ok: false, message: store.message, productName: null }
  let days = store.days
  let estimate = store.estimate
  for (const product of products) {
    const zones = productZones.get(product.slug)
    if (!zones) continue
    const check = checkPincode(rules, pincode, zones)
    if (check.status !== 'available') return { ok: false, message: `${product.name} is not delivered to ${store.pincode} yet. Remove it to continue.`, productName: product.name }
    if (check.days !== null && (days === null || check.days > days)) {
      days = check.days
      estimate = check.estimate
    }
  }
  return { ok: true, days, estimate }
}
