import { defineArrayMember, defineField, defineType } from 'sanity'

// A branch or delivery point, shown on the Locations, home and Contact pages.
export const location = defineType({
  name: 'location',
  title: 'Location',
  type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Name', type: 'string', description: 'For example "Mayur Vihar Phase-3".', validation: (rule) => rule.required() }),
    defineField({ name: 'area', title: 'Area', type: 'string', description: 'Shown above the name, for example "New Kondli".' }),
    defineField({
      name: 'addresses',
      title: 'Addresses',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
      description: 'Add a second address only when one branch has two premises.',
      validation: (rule) => rule.required().min(1),
    }),
    defineField({ name: 'pincode', title: 'Pincode', type: 'string', validation: (rule) => rule.required().regex(/^\d{6}$/, { name: '6 digits' }) }),
    defineField({
      name: 'mapsUrl',
      title: 'Google Maps link',
      type: 'url',
      description: 'In Google Maps, open the place, tap Share and paste the link.',
      validation: (rule) => rule.required().uri({ scheme: ['https'] }),
    }),
    defineField({
      name: 'openingHours',
      title: 'Opening hours',
      type: 'string',
      description: 'For example "10 AM to 7 PM, closed Sunday". Leave empty to use the hours in Site settings.',
    }),
    defineField({ name: 'deliveryPoint', title: 'Free home delivery point', type: 'boolean', description: 'Highlights this location as a free home delivery point.', initialValue: false }),
    defineField({ name: 'featured', title: 'Show on the home page', type: 'boolean', description: 'Shown first in the home page locations row.', initialValue: false }),
    defineField({ name: 'sortOrder', title: 'Position', type: 'number', initialValue: 100 }),
  ],
  orderings: [{ title: 'Position', name: 'sortOrder', by: [{ field: 'sortOrder', direction: 'asc' }] }],
  preview: {
    select: { title: 'name', area: 'area', pincode: 'pincode', deliveryPoint: 'deliveryPoint', featured: 'featured' },
    prepare: ({ title, area, pincode, deliveryPoint, featured }) => ({
      title,
      subtitle: [area, pincode, deliveryPoint && 'Free home delivery', featured && 'On home page'].filter(Boolean).join(' · '),
    }),
  },
})
