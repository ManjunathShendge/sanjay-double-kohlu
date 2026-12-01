import { defineField, defineType } from 'sanity'

// Standalone pages: About us, Our farms, guides, and legal policies.
export const page = defineType({
  name: 'page',
  title: 'Page',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'URL slug',
      type: 'slug',
      options: { source: 'title', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'kind',
      title: 'Page type',
      type: 'string',
      options: {
        list: [
          { title: 'Information (About, Our farms)', value: 'info' },
          { title: 'Guide (What is cold-pressed oil?)', value: 'guide' },
          { title: 'Policy (Privacy, Shipping, Refunds, Terms)', value: 'policy' },
        ],
        layout: 'radio',
      },
      initialValue: 'info',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'body',
      title: 'Body',
      type: 'blockContent',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'seo',
      title: 'SEO',
      type: 'seo',
    }),
  ],
  preview: {
    select: { title: 'title', kind: 'kind', slug: 'slug.current' },
    prepare: ({ title, kind, slug }) => ({
      title,
      subtitle: `${{ info: 'Information', guide: 'Guide', policy: 'Policy' }[kind as string] ?? ''} · /${slug ?? ''}`,
    }),
  },
})
