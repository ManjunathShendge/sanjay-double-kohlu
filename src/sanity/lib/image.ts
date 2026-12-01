import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url'

import { dataset, projectId } from '../env'

const builder = createImageUrlBuilder({ projectId, dataset })

/** Builds a Sanity CDN URL for an image, e.g. urlFor(image).width(800).url(). */
export function urlFor(source: SanityImageSource) {
  return builder.image(source).auto('format')
}
