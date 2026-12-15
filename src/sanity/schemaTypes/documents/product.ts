import { defineArrayMember, defineField, defineType } from 'sanity'

import { apiVersion } from '../../env'
import { missingDeclarations, PRODUCT_DEFAULTS_QUERY, USES_DEFAULT, type ProductDefaults } from '../../productDefaults'

export const extractionMethods = [
  { title: 'Cold pressed', value: 'cold-pressed' },
  { title: 'Wood pressed (kachi ghani)', value: 'wood-pressed' },
  { title: 'Expeller pressed', value: 'expeller-pressed' },
  { title: 'Refined', value: 'refined' },
]

// Product content and pricing. Stock levels and orders are NOT stored here:
// they live in the app database and are matched to variants by SKU.
export const product = defineType({
  name: 'product',
  title: 'Product',
  type: 'document',
  groups: [
    { name: 'main', title: 'Main', default: true },
    { name: 'variants', title: 'Sizes & prices' },
    { name: 'details', title: 'Details' },
    { name: 'legal', title: 'Legal' },
    { name: 'source', title: 'Catalog source' },
    { name: 'seo', title: 'SEO' },
  ],
  fields: [
    defineField({
      name: 'kind',
      title: 'Product kind',
      type: 'string',
      group: 'main',
      options: {
        list: [
          { title: 'Single product', value: 'single' },
          { title: 'Bundle (taster pack, gift hamper)', value: 'bundle' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'single',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'title',
      title: 'Name',
      type: 'string',
      group: 'main',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'titleHindi',
      title: 'Hindi name',
      type: 'string',
      group: 'main',
    }),
    defineField({
      name: 'variety',
      title: 'Variety',
      type: 'string',
      group: 'main',
      description: 'For example, Gurbandi or Mamra. Different oils remain separate products; pack quantities are variants.',
    }),
    defineField({
      name: 'intendedUse',
      title: 'Intended use',
      type: 'string',
      group: 'details',
      description: 'Confirm from the product label before assigning cooking or body-care collections.',
      options: {
        list: [
          { title: 'Needs confirmation', value: 'unconfirmed' },
          { title: 'Food', value: 'food' },
          { title: 'External use only', value: 'external' },
          { title: 'Other (describe in How to use)', value: 'other' },
        ],
      },
      initialValue: 'unconfirmed',
      validation: (rule) => rule.required().custom((value) =>
        value === 'unconfirmed' ? 'Confirm the intended use from the product label before publishing.' : true,
      ),
    }),
    defineField({
      name: 'slug',
      title: 'URL slug',
      type: 'slug',
      group: 'main',
      options: { source: 'title', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'collections',
      title: 'Collections',
      type: 'array',
      group: 'main',
      description: 'Categories and "shop by" groups this product appears in.',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'collection' }] })],
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: 'images',
      title: 'Images',
      type: 'array',
      group: 'main',
      description:
        'The first image is the main image. Include a clear photo of the label showing MRP, net quantity and batch details.',
      of: [
        defineArrayMember({
          type: 'image',
          options: { hotspot: true },
          fields: [
            defineField({
              name: 'alt',
              title: 'Alternative text',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
          ],
        }),
      ],
      // Not required: until a photo is added the store shows the placeholder image.
      validation: (rule) => rule.min(1).warning('Add at least one photo. Until then the store shows a "Photo coming soon" image.'),
    }),
    defineField({
      name: 'shortDescription',
      title: 'Short description',
      type: 'text',
      rows: 3,
      group: 'main',
      validation: (rule) => rule.required().max(300),
    }),
    defineField({
      name: 'variants',
      title: 'Sizes & prices',
      type: 'array',
      group: 'variants',
      description: 'Each size or pack is sold separately and has its own SKU and price.',
      of: [defineArrayMember({ type: 'productVariant' })],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: 'deliveryZones',
      title: 'Deliver only to these zones',
      type: 'array',
      group: 'variants',
      description: 'Leave empty to deliver this product wherever the store delivers. Add zones to limit it, for example heavy tins to nearby areas.',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'deliveryZone' }] })],
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: 'bundleItems',
      title: 'Bundle contents',
      type: 'array',
      group: 'variants',
      of: [defineArrayMember({ type: 'bundleItem' })],
      hidden: ({ document }) => document?.kind !== 'bundle',
      validation: (rule) =>
        rule.custom((items, context) =>
          context.document?.kind === 'bundle' && (!items || items.length === 0)
            ? 'A bundle needs at least one item.'
            : true,
        ),
    }),
    defineField({
      name: 'description',
      title: 'Full description',
      type: 'blockContent',
      group: 'details',
    }),
    defineField({
      name: 'highlights',
      title: 'Highlights',
      type: 'array',
      group: 'details',
      description: 'Short selling points, such as "Cold pressed" or "No preservatives".',
      of: [defineArrayMember({ type: 'string' })],
    }),
    defineField({
      name: 'extractionMethod',
      title: 'Extraction method',
      type: 'string',
      group: 'details',
      description: `For oils only. ${USES_DEFAULT}`,
      options: { list: extractionMethods },
    }),
    defineField({
      name: 'ingredients',
      title: 'Ingredients',
      type: 'text',
      rows: 2,
      group: 'details',
    }),
    defineField({
      name: 'usageInstructions',
      title: 'How to use',
      type: 'text',
      rows: 3,
      group: 'details',
    }),
    defineField({
      name: 'storageInstructions',
      title: 'Storage instructions',
      type: 'text',
      rows: 2,
      group: 'details',
      description: USES_DEFAULT,
    }),
    defineField({
      name: 'certifications',
      title: 'Certifications',
      type: 'array',
      group: 'details',
      of: [defineArrayMember({ type: 'string' })],
      options: { layout: 'tags' },
    }),
    defineField({
      name: 'compliance',
      title: 'Legal declarations',
      type: 'productCompliance',
      group: 'legal',
      validation: (rule) =>
        rule.custom(async (compliance, context) => {
          const defaults = await context.getClient({ apiVersion }).fetch<ProductDefaults | null>(PRODUCT_DEFAULTS_QUERY)
          const missing = missingDeclarations(compliance as Record<string, unknown> | undefined, defaults)
          return missing.length
            ? `Missing here and in Site settings > Product defaults: ${missing.join(', ')}.`
            : true
        }),
    }),
    defineField({
      name: 'catalogSource',
      title: 'Catalog source',
      type: 'object',
      group: 'source',
      description: 'Internal provenance and review notes. Not customer-facing copy.',
      fields: [
        defineField({ name: 'reference', title: 'Source reference', type: 'string' }),
        defineField({ name: 'notes', title: 'Items to confirm', type: 'text', rows: 5 }),
      ],
    }),
    defineField({
      name: 'seo',
      title: 'SEO',
      type: 'seo',
      group: 'seo',
    }),
  ],
  preview: {
    select: { title: 'title', kind: 'kind', media: 'images.0', variants: 'variants' },
    prepare({ title, kind, media, variants }) {
      const count = Array.isArray(variants) ? variants.length : 0
      return {
        title,
        subtitle: `${kind === 'bundle' ? 'Bundle' : 'Product'} · ${count} size${count === 1 ? '' : 's'}`,
        media,
      }
    },
  },
})
