import { defineField, defineType } from 'sanity'

// A group of products: a category (Cold pressed oils), a "shop by" need
// (Heart health), or a campaign (Gifting, New launches).
export const collection = defineType({
  name: 'collection',
  title: 'Collection',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Name',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'URL slug',
      type: 'slug',
      options: { source: 'title', maxLength: 96 },
      validation: (rule) => rule.required().custom((slug) => slug?.current === 'all' ? 'The slug all is reserved for Shop All.' : true),
    }),
    defineField({
      name: 'kind',
      title: 'Collection type',
      type: 'string',
      options: {
        list: [
          { title: 'Category', value: 'category' },
          { title: 'Shop by need', value: 'need' },
          { title: 'Campaign', value: 'campaign' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'category',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'image',
      title: 'Image',
      type: 'image',
      options: { hotspot: true },
      fields: [defineField({ name: 'alt', title: 'Alternative text', type: 'string' })],
    }),
    defineField({ name: 'showInNavigation', title: 'Show in navigation', type: 'boolean', initialValue: true }),
    defineField({
      name: 'sortOrder',
      title: 'Menu position',
      type: 'number',
      description: 'Lower numbers appear first in menus.',
      initialValue: 100,
    }),
    defineField({
      name: 'seo',
      title: 'SEO',
      type: 'seo',
    }),
  ],
  orderings: [
    { title: 'Menu position', name: 'sortOrder', by: [{ field: 'sortOrder', direction: 'asc' }] },
  ],
  preview: {
    select: { title: 'title', kind: 'kind', media: 'image' },
    prepare: ({ title, kind, media }) => ({
      title,
      subtitle: { category: 'Category', need: 'Shop by need', campaign: 'Campaign' }[
        kind as string
      ],
      media,
    }),
  },
})
