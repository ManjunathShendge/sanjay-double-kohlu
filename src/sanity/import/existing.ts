// Reads what the planner needs to merge a sheet onto the current catalog.
// Shared by the Studio Import sheet tool and the CLI import script.
import type { SanityClient } from '@sanity/client'

import { PRODUCT_DEFAULTS_QUERY, type ProductDefaults } from '../productDefaults'
import type { ExistingData } from './plan'
import type { SheetKind } from './sheet-format'

export async function loadExisting(client: SanityClient, kind: SheetKind, imageUrls: string[]): Promise<ExistingData> {
  const [documents, collections, zones, assets, settings] = await Promise.all([
    client.fetch(`*[_type == $kind]`, { kind }),
    client.fetch(`*[_type == "collection"]{_id, title, "slug": slug.current}`),
    client.fetch(`*[_type == "deliveryZone"]{_id, name}`),
    imageUrls.length
      ? client.fetch<{ _id: string; url: string }[]>(`*[_type == "sanity.imageAsset" && source.id in $urls]{_id, "url": source.id}`, { urls: imageUrls })
      : Promise.resolve([]),
    client.fetch<{ defaults: ProductDefaults | null; fssai: string | null } | null>(`{ "defaults": ${PRODUCT_DEFAULTS_QUERY}, "fssai": *[_id == "siteSettings"][0].fssaiLicence }`),
  ])
  return {
    documents, collections, zones, images: new Map(assets.map((a) => [a.url, a._id])),
    defaults: settings?.defaults, storeFssai: settings?.fssai,
  }
}
