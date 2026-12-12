import { defineField, defineType } from 'sanity'

import { PINCODE_HELP, pincodeListRule } from './deliveryZone'

// Single document that decides which pincodes the store delivers to. The zones
// themselves are separate documents, so products can be limited to some of them.
export const deliverySettings = defineType({
  name: 'deliverySettings',
  title: 'Delivery areas',
  type: 'document',
  fields: [
    defineField({
      name: 'coverage',
      title: 'Where do you deliver?',
      type: 'string',
      description: 'With "only listed", add at least one delivery zone, otherwise no pincode can place an order.',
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
      name: 'blockedPincodes',
      title: 'Blocked pincodes',
      description: `Never delivered to, even if they fall inside a zone. ${PINCODE_HELP}`,
      type: 'text',
      rows: 4,
      validation: (rule) => rule.custom(pincodeListRule),
    }),
    defineField({
      name: 'defaultDays',
      title: 'Default delivery days',
      type: 'number',
      description: 'Used for pincodes outside every zone when you deliver everywhere.',
      validation: (rule) => rule.integer().min(0).max(30),
    }),
    defineField({
      name: 'defaultEstimate',
      title: 'Default delivery time shown to customers',
      type: 'string',
      description: 'Optional wording, for example "4–7 days".',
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
