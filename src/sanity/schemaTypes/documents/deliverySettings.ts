import { defineArrayMember, defineField, defineType } from 'sanity'

import { parsePincodeList } from '../../../features/shipping/pincodes'

const PINCODE_HELP = 'Paste pincodes separated by commas, spaces or new lines. Use a dash for a range, for example 411001-411062.'

/** Flags anything in a pasted pincode list that is not a 6-digit pincode or range. */
function pincodeListRule(text: string | undefined) {
  const { invalid } = parsePincodeList(text)
  if (!invalid.length) return true
  const shown = invalid.slice(0, 5).join(', ')
  return `Not a valid pincode or range: ${shown}${invalid.length > 5 ? ` and ${invalid.length - 5} more` : ''}`
}

// Single document that decides which pincodes the store delivers to.
export const deliverySettings = defineType({
  name: 'deliverySettings',
  title: 'Delivery areas',
  type: 'document',
  fields: [
    defineField({
      name: 'coverage',
      title: 'Where do you deliver?',
      type: 'string',
      options: {
        list: [
          { title: 'Only to the pincodes listed in delivery zones', value: 'listed' },
          { title: 'Everywhere in India, except blocked pincodes', value: 'everywhere' },
        ],
        layout: 'radio',
      },
      initialValue: 'listed',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'zones',
      title: 'Delivery zones',
      description: 'Group serviceable pincodes into zones, each with its own delivery time.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'deliveryZone',
          fields: [
            defineField({
              name: 'name',
              title: 'Zone name',
              type: 'string',
              description: 'For your reference, for example "Pune city" or "Maharashtra".',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'pincodes',
              title: 'Serviceable pincodes',
              type: 'text',
              rows: 5,
              description: PINCODE_HELP,
              validation: (rule) => rule.required().custom(pincodeListRule),
            }),
            defineField({
              name: 'estimate',
              title: 'Delivery time',
              type: 'string',
              description: 'Shown to customers, for example "2–4 days". Leave empty to use the default.',
            }),
          ],
          preview: {
            select: { title: 'name', pincodes: 'pincodes', estimate: 'estimate' },
            prepare: ({ title, pincodes, estimate }) => {
              const count = parsePincodeList(pincodes).ranges.length
              return {
                title: title || 'Unnamed zone',
                subtitle: [`${count} ${count === 1 ? 'entry' : 'entries'}`, estimate].filter(Boolean).join(' · '),
              }
            },
          },
        }),
      ],
      validation: (rule) =>
        rule.custom((zones, context) =>
          (context.document?.coverage ?? 'listed') === 'listed' && !zones?.length
            ? 'Add at least one zone, otherwise no pincode can place an order.'
            : true),
    }),
    defineField({
      name: 'blockedPincodes',
      title: 'Blocked pincodes',
      description: `Never delivered to, even if they fall inside a zone. ${PINCODE_HELP}`,
      type: 'text',
      rows: 4,
      validation: (rule) => rule.custom(pincodeListRule),
    }),
    defineField({
      name: 'defaultEstimate',
      title: 'Default delivery time',
      type: 'string',
      description: 'Used when a zone has no delivery time of its own, for example "4–7 days".',
    }),
    defineField({
      name: 'unavailableMessage',
      title: 'Message for pincodes you do not deliver to',
      type: 'string',
      description: 'Leave empty to show "Sorry, we do not deliver to this pincode yet."',
    }),
  ],
  preview: {
    prepare: () => ({ title: 'Delivery areas' }),
  },
})
