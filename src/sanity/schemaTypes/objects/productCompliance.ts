import { defineField, defineType } from 'sanity'

// Mandatory declarations for packaged goods sold online in India, under the
// Legal Metrology (Packaged Commodities) Rules and FSSAI. Confirm with counsel.
export const productCompliance = defineType({
  name: 'productCompliance',
  title: 'Legal declarations',
  type: 'object',
  options: { collapsible: true, collapsed: false },
  fields: [
    defineField({
      name: 'manufacturerName',
      title: 'Manufacturer, packer or importer name',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'manufacturerAddress',
      title: 'Manufacturer, packer or importer address',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'countryOfOrigin',
      title: 'Country of origin',
      type: 'string',
      initialValue: 'India',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'fssaiLicenseNumber',
      title: 'FSSAI licence number',
      type: 'string',
      description: 'Required for food products, including edible oils.',
      validation: (rule) =>
        rule.regex(/^\d{14}$/, { name: 'FSSAI number' }).error('FSSAI numbers are 14 digits.'),
    }),
    defineField({
      name: 'hsnCode',
      title: 'HSN code',
      type: 'string',
      description: 'Printed on GST invoices.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'gstRatePercent',
      title: 'GST rate (%)',
      type: 'number',
      options: { list: [0, 5, 12, 18, 28] },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'shelfLifeMonths',
      title: 'Best before (months from packing)',
      type: 'number',
      validation: (rule) => rule.integer().positive(),
    }),
    defineField({
      name: 'consumerCare',
      title: 'Consumer care details',
      type: 'text',
      rows: 3,
      description: 'Name, address, phone and email for complaints.',
      validation: (rule) => rule.required(),
    }),
  ],
})
