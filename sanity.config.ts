'use client'

// Sanity Studio configuration, mounted at /studio by src/app/studio/[[...tool]]/page.tsx.
import { UploadIcon } from '@sanity/icons/Upload'
import { visionTool } from '@sanity/vision'
import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'

import { apiVersion, dataset, projectId, studioUrl } from './src/sanity/env'
import { ImportTool } from './src/sanity/import/ImportTool'
import { schemaTypes, singletonTypes } from './src/sanity/schemaTypes'
import { structure } from './src/sanity/structure'

export default defineConfig({
  name: 'default',
  title: 'Store CMS',
  basePath: studioUrl,
  projectId,
  dataset,
  schema: {
    types: schemaTypes,
    // Hide singletons from the global "Create new" menu.
    templates: (templates) => templates.filter(({ schemaType }) => !singletonTypes.has(schemaType)),
  },
  document: {
    // Singletons can only be published or reverted, never duplicated or deleted.
    actions: (actions, { schemaType }) =>
      singletonTypes.has(schemaType)
        ? actions.filter(
            ({ action }) => action && ['publish', 'discardChanges', 'restore'].includes(action),
          )
        : actions,
  },
  // Bulk add or update products and collections from a CSV sheet.
  tools: (prev) => [...prev, { name: 'import', title: 'Import sheet', icon: UploadIcon, component: ImportTool }],
  plugins: [
    structureTool({ structure }),
    // GROQ query playground, only in local development.
    ...(process.env.NODE_ENV === 'development'
      ? [visionTool({ defaultApiVersion: apiVersion })]
      : []),
  ],
})
