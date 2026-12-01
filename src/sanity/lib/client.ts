import { createClient } from 'next-sanity'

import { apiVersion, dataset, projectId, studioUrl } from '../env'

export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  // The CDN serves published content fast and cheaply. Draft reads bypass it automatically.
  useCdn: true,
  perspective: 'published',
  stega: { studioUrl },
})
