import { defineField, defineType } from 'sanity'

export const faq = defineType({
  name: 'faq',
  title: 'FAQ',
  type: 'document',
  fields: [
    defineField({
      name: 'question',
      title: 'Question',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'answer',
      title: 'Answer',
      type: 'blockContent',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'topic',
      title: 'Topic',
      type: 'string',
      options: {
        list: ['Orders', 'Shipping', 'Returns & refunds', 'Payments', 'Products'].map((t) => ({
          title: t,
          value: t.toLowerCase().replace(/[^a-z]+/g, '-'),
        })),
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'sortOrder',
      title: 'Position',
      type: 'number',
      initialValue: 100,
    }),
  ],
  orderings: [
    { title: 'Position', name: 'sortOrder', by: [{ field: 'sortOrder', direction: 'asc' }] },
  ],
  preview: {
    select: { title: 'question', subtitle: 'topic' },
  },
})
