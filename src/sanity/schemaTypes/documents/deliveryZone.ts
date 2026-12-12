import { defineField, defineType } from 'sanity'

import { parsePincodeList } from '../../../features/shipping/pincodes'

export const PINCODE_HELP = 'Paste pincodes separated by commas, spaces or new lines. Use a dash for a range, for example 411001-411062.'

/** Flags anything in a pasted pincode list that is not a 6-digit pincode or range. */
export function pincodeListRule(text: string | undefined) {
  const { invalid } = parsePincodeList(text)
  if (!invalid.length) return true
  const shown = invalid.slice(0, 5).join(', ')
  return `Not a valid pincode or range: ${shown}${invalid.length > 5 ? ` and ${invalid.length - 5} more` : ''}`
}

// A group of serviceable pincodes. Products can be limited to some zones.
export const deliveryZone = defineType({
  name: 'deliveryZone',
  title: 'Delivery zone',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Zone name',
      type: 'string',
      description: 'For your reference, for example "Shahdara" or "East Delhi".',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'pincodes',
      title: 'Serviceable pincodes',
      type: 'text',
      rows: 6,
      description: PINCODE_HELP,
      validation: (rule) => rule.required().custom(pincodeListRule),
    }),
    defineField({
      name: 'days',
      title: 'Delivered within (days)',
      type: 'number',
      description: 'Sets the expected delivery date on each order. 0 means the same day. Leave empty if it varies; staff can then set the date on each order.',
      validation: (rule) => rule.integer().min(0).max(30),
    }),
    defineField({
      name: 'estimate',
      title: 'Delivery time shown to customers',
      type: 'string',
      description: 'Optional wording such as "Same day" or "2–3 days". Leave empty to show "within N days".',
    }),
  ],
  preview: {
    select: { title: 'name', pincodes: 'pincodes', days: 'days' },
    prepare: ({ title, pincodes, days }) => {
      const count = parsePincodeList(pincodes).ranges.length
      return {
        title: title || 'Unnamed zone',
        subtitle: [`${count} ${count === 1 ? 'entry' : 'entries'}`, typeof days === 'number' ? `${days} ${days === 1 ? 'day' : 'days'}` : null].filter(Boolean).join(' · '),
      }
    },
  },
})
