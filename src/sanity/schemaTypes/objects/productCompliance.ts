import { defineField, defineType } from 'sanity'

import { USES_DEFAULT } from '../../productDefaults'

// Mandatory declarations for packaged goods sold online in India, under the
// Legal Metrology (Packaged Commodities) Rules and FSSAI. Confirm with counsel.
// Blank fields fall back to Site settings > Product defaults; the product's
// `compliance` field checks that every required one is covered by one or the other.
export const productCompliance = defineType({
  name: 'productCompliance',
  title: 'Legal declarations',
  type: 'object',
  description: 'Only fill in what differs from the store defaults in Site settings.',
  options: { collapsible: true, collapsed: false },
  fields: [
    defineField({
      name: 'manufacturerName',
      title: 'Manufacturer, packer or importer name',
      type: 'string',
      description: USES_DEFAULT,
    }),
    defineField({
      name: 'manufacturerAddress',
      title: 'Manufacturer, packer or importer address',
      type: 'text',
      rows: 3,
      description: USES_DEFAULT,
    }),
    defineField({
      name: 'countryOfOrigin',
      title: 'Country of origin',
      type: 'string',
      description: USES_DEFAULT,
    }),
    defineField({
      name: 'fssaiLicenseNumber',
      title: 'FSSAI licence number',
      type: 'string',
      description: 'Leave blank to use the store FSSAI number from Site settings. Shown for food products only.',
      validation: (rule) =>
        rule.regex(/^\d{14}$/, { name: 'FSSAI number' }).error('FSSAI numbers are 14 digits.'),
    }),
    defineField({
      name: 'hsnCode',
      title: 'HSN code',
      type: 'string',
      description: `Printed on GST invoices. ${USES_DEFAULT}`,
    }),
    defineField({
      name: 'gstRatePercent',
      title: 'GST rate (%)',
      type: 'number',
      description: USES_DEFAULT,
      options: { list: [0, 5, 12, 18, 28] },
    }),
    defineField({
      name: 'shelfLifeMonths',
      title: 'Best before (months from packing)',
      type: 'number',
      description: USES_DEFAULT,
      validation: (rule) => rule.integer().positive(),
    }),
    defineField({
      name: 'consumerCare',
      title: 'Consumer care details',
      type: 'text',
      rows: 3,
      description: `Name, address, phone and email for complaints. ${USES_DEFAULT}`,
    }),
  ],
})
