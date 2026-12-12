import type { SchemaTypeDefinition } from 'sanity'

import { collection } from './documents/collection'
import { deliverySettings } from './documents/deliverySettings'
import { deliveryZone } from './documents/deliveryZone'
import { faq } from './documents/faq'
import { location } from './documents/location'
import { page } from './documents/page'
import { post } from './documents/post'
import { review } from './documents/review'
import { product } from './documents/product'
import { siteSettings } from './documents/siteSettings'
import { blockContent } from './objects/blockContent'
import { bundleItem } from './objects/bundleItem'
import { productCompliance } from './objects/productCompliance'
import { productVariant } from './objects/productVariant'
import { seo } from './objects/seo'

export const schemaTypes: SchemaTypeDefinition[] = [
  // Documents
  product,
  collection,
  post,
  page,
  faq,
  review,
  siteSettings,
  deliverySettings,
  deliveryZone,
  location,
  // Objects
  productVariant,
  bundleItem,
  productCompliance,
  blockContent,
  seo,
]

/** Document types that exist only once and cannot be created or deleted. */
export const singletonTypes = new Set(['siteSettings', 'deliverySettings'])
