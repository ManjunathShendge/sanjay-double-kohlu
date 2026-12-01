import { defineArrayMember, defineField, defineType } from 'sanity'

// Single document holding store-wide details shown in the header and footer.
export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  fields: [
    defineField({
      name: 'storeName',
      title: 'Store name',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'announcement',
      title: 'Announcement bar',
      type: 'string',
      description: 'Short message shown at the top of every page, such as a free-shipping offer.',
    }),
    defineField({
      name: 'supportEmail',
      title: 'Support email',
      type: 'string',
      validation: (rule) => rule.email(),
    }),
    defineField({
      name: 'salesEmail',
      title: 'Sales and bulk orders email',
      type: 'string',
      validation: (rule) => rule.email(),
    }),
    defineField({
      name: 'phoneNumbers',
      title: 'Phone numbers',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
    }),
    defineField({
      name: 'whatsappNumber',
      title: 'WhatsApp number',
      type: 'string',
      description: 'Include the country code, for example +919000000000.',
    }),
    defineField({
      name: 'address',
      title: 'Registered address',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'socialLinks',
      title: 'Social media links',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'platform',
              title: 'Platform',
              type: 'string',
              options: {
                list: ['Instagram', 'Facebook', 'YouTube', 'X', 'LinkedIn', 'Pinterest'],
              },
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'url',
              title: 'URL',
              type: 'url',
              validation: (rule) => rule.required(),
            }),
          ],
          preview: { select: { title: 'platform', subtitle: 'url' } },
        }),
      ],
    }),
    defineField({
      name: 'defaultSeo',
      title: 'Default SEO',
      type: 'seo',
      description: 'Used on pages that do not set their own SEO fields.',
    }),
  ],
  preview: {
    prepare: () => ({ title: 'Site settings' }),
  },
})
