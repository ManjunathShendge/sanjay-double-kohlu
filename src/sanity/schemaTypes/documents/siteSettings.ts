import { defineArrayMember, defineField, defineType } from 'sanity'

import { extractionMethods } from './product'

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
      name: 'fssaiLicence',
      title: 'FSSAI licence number',
      type: 'string',
      description: 'The 14-digit number from your FSSAI licence. Shown on the home page once filled in.',
      validation: (rule) => rule.regex(/^\d{14}$/, { name: '14 digits' }),
    }),
    defineField({
      name: 'businessHours',
      title: 'Opening hours',
      type: 'string',
      description: 'When customers can call or visit, for example 10 AM to 7 PM.',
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
      name: 'productDefaults',
      title: 'Product defaults',
      type: 'object',
      description:
        'Details shared by most products. Every product uses these unless its own page or the import sheet gives a different value, so a change here updates all products at once. The FSSAI number above is used for food products.',
      options: { collapsible: true, collapsed: false },
      fields: [
        defineField({ name: 'manufacturerName', title: 'Manufacturer, packer or importer name', type: 'string' }),
        defineField({ name: 'manufacturerAddress', title: 'Manufacturer, packer or importer address', type: 'text', rows: 3 }),
        defineField({ name: 'countryOfOrigin', title: 'Country of origin', type: 'string', initialValue: 'India' }),
        defineField({
          name: 'consumerCare',
          title: 'Consumer care details',
          type: 'text',
          rows: 3,
          description: 'Name, address, phone and email for complaints.',
        }),
        defineField({ name: 'hsnCode', title: 'HSN code', type: 'string', description: 'Optional. Printed on GST invoices, for example 1515 for most edible oils. Products can go live without one.' }),
        defineField({ name: 'gstRatePercent', title: 'GST rate (%)', type: 'number', options: { list: [0, 5, 12, 18, 28] } }),
        defineField({
          name: 'shelfLifeMonths',
          title: 'Best before (months from packing)',
          type: 'number',
          validation: (rule) => rule.integer().positive(),
        }),
        defineField({ name: 'extractionMethod', title: 'Extraction method', type: 'string', options: { list: extractionMethods } }),
        defineField({ name: 'storageInstructions', title: 'Storage instructions', type: 'text', rows: 2 }),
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
