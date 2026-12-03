import 'server-only'

import { defineQuery } from 'next-sanity'

import { cachedSanity, publishedFetchOptions } from '@/sanity/lib/live'

import { checkPincode, DELIVER_EVERYWHERE, parsePincodeList, type DeliveryRules, type PincodeCheck } from '../pincodes'

export const DELIVERY_SETTINGS_QUERY = defineQuery(`
  *[_type == "deliverySettings" && _id == "deliverySettings"][0] {
    coverage, blockedPincodes, defaultEstimate, unavailableMessage,
    "zones": zones[] { name, pincodes, estimate }
  }
`)

/** The published delivery areas. Until an admin publishes them, every pincode is served. */
export async function getDeliveryRules(): Promise<DeliveryRules> {
  const { data } = await cachedSanity({ query: DELIVERY_SETTINGS_QUERY, ...publishedFetchOptions })
  if (!data) return DELIVER_EVERYWHERE
  return {
    coverage: data.coverage === 'everywhere' ? 'everywhere' : 'listed',
    zones: (data.zones ?? []).map((zone) => ({
      name: zone.name?.trim() || 'Delivery zone',
      ranges: parsePincodeList(zone.pincodes).ranges,
      estimate: zone.estimate?.trim() || null,
    })),
    blocked: parsePincodeList(data.blockedPincodes).ranges,
    defaultEstimate: data.defaultEstimate?.trim() || null,
    unavailableMessage: data.unavailableMessage?.trim() || null,
  }
}

export async function checkDelivery(pincode: string): Promise<PincodeCheck> {
  return checkPincode(await getDeliveryRules(), pincode)
}
