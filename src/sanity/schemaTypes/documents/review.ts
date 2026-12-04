import { defineField, defineType } from 'sanity'

// A real customer review, entered with the customer's permission. The home page shows
// published reviews only, and the section stays hidden until there is at least one.
export const review = defineType({
  name: 'review',
  title: 'Customer review',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Customer name',
      type: 'string',
      description: 'As the customer agreed to be named, for example “Priya S.”.',
      validation: (rule) => rule.required().max(60),
    }),
    defineField({
      name: 'location',
      title: 'City',
      type: 'string',
      validation: (rule) => rule.max(60),
    }),
    defineField({
      name: 'rating',
      title: 'Rating',
      type: 'number',
      options: { list: [5, 4, 3, 2, 1] },
      validation: (rule) => rule.required().integer().min(1).max(5),
    }),
    defineField({
      name: 'quote',
      title: 'Review',
      type: 'text',
      rows: 4,
      description: 'The customer’s own words.',
      validation: (rule) => rule.required().min(20).max(400),
    }),
    defineField({
      name: 'product',
      title: 'Product reviewed',
      type: 'reference',
      to: [{ type: 'product' }],
    }),
    defineField({
      name: 'reviewedAt',
      title: 'Date of review',
      type: 'date',
      validation: (rule) => rule.required(),
    }),
  ],
  orderings: [{ title: 'Newest first', name: 'reviewedDesc', by: [{ field: 'reviewedAt', direction: 'desc' }] }],
  preview: {
    select: { title: 'name', rating: 'rating', subtitle: 'quote' },
    prepare: ({ title, rating, subtitle }) => ({
      title: `${'★'.repeat(rating ?? 0)} ${title ?? 'Unnamed'}`,
      subtitle,
    }),
  },
})
