import { defineField, defineType } from 'sanity'

import { apiVersion } from '../../env'

// One sellable size and pack of a product, such as "1 L bottle" or "15 L tin".
// The SKU links this variant to stock and orders, which live in the app database.
export const productVariant = defineType({
  name: 'productVariant',
  title: 'Variant',
  type: 'object',
  fields: [
    defineField({ name: 'label', title: 'Pack label', type: 'string', description: 'Optional display label, for example 500 g jar or Pack of 3.' }),
    defineField({
      name: 'sku',
      title: 'SKU',
      type: 'string',
      description:
        'Unique stock code. Stock and orders are tracked against this code, so never change it after the variant has been sold.',
      validation: (rule) =>
        rule
          .required()
          .regex(/^[A-Z0-9-]+$/, { name: 'SKU format' })
          .error('Use capital letters, numbers and hyphens only.')
          .custom(async (sku, context) => {
            if (!sku) return true
            const variants = (context.document?.variants ?? []) as { sku?: string }[]
            if (variants.filter((v) => v.sku === sku).length > 1) {
              return 'This SKU is used twice in this product.'
            }
            const id = (context.document?._id ?? '').replace(/^drafts\./, '')
            const client = context.getClient({ apiVersion })
            const count = await client.fetch<number>(
              'count(*[_type == "product" && !(_id in [$id, $draftId]) && $sku in variants[].sku])',
              { id, draftId: `drafts.${id}`, sku },
            )
            return count === 0 ? true : 'Another product already uses this SKU.'
          }),
    }),
    defineField({
      name: 'netQuantity',
      title: 'Net quantity',
      type: 'object',
      description: 'Legally required declaration, exactly as printed on the pack.',
      options: { columns: 2 },
      fields: [
    defineField({ name: 'label', title: 'Pack label', type: 'string', description: 'Optional display label, for example 500 g jar or Pack of 3.' }),
        defineField({
          name: 'value',
          title: 'Amount',
          type: 'number',
          validation: (rule) => rule.required().positive(),
        }),
        defineField({
          name: 'unit',
          title: 'Unit',
          type: 'string',
          options: {
            list: [
              { title: 'ml', value: 'ml' },
              { title: 'L', value: 'l' },
              { title: 'g', value: 'g' },
              { title: 'kg', value: 'kg' },
              { title: 'pieces', value: 'pieces' },
            ],
          },
          validation: (rule) => rule.required(),
        }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'listedWeightGrams',
      title: 'Weight stated in the price sheet (g)',
      type: 'number',
      description: 'Optional source information: the supplied sheet lists 1 L (900 g) and 1 kg (1000 g). This is not a universal conversion or the packed shipping weight.',
      validation: (rule) => rule.positive().integer(),
    }),
    defineField({
      name: 'packingCharge',
      title: 'Packing charge',
      type: 'string',
      description: 'The supplied sheet states no packing charge for purchases by kilogram. Confirm the terms for other sizes.',
      options: {
        list: [
          { title: 'Needs confirmation', value: 'unconfirmed' },
          { title: 'Included (no additional packing charge)', value: 'included' },
        ],
      },
      initialValue: 'unconfirmed',
    }),
    defineField({
      name: 'packType',
      title: 'Pack type',
      type: 'string',
      options: {
        list: ['Bottle', 'Jar', 'Pouch', 'Can', 'Tin', 'Box'].map((v) => ({
          title: v,
          value: v.toLowerCase(),
        })),
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'mrp',
      title: 'MRP (₹)',
      type: 'number',
      description: 'Maximum retail price including all taxes.',
      validation: (rule) => rule.required().positive().precision(2),
    }),
    defineField({
      name: 'price',
      title: 'Selling price (₹)',
      type: 'number',
      description: 'Price the customer pays, including tax. Must not exceed MRP.',
      validation: (rule) =>
        rule
          .required()
          .positive()
          .precision(2)
          .custom((price, context) => {
            const mrp = (context.parent as { mrp?: number } | undefined)?.mrp
            return price === undefined || mrp === undefined || price <= mrp
              ? true
              : 'Selling price cannot be higher than MRP.'
          }),
    }),
    defineField({
      name: 'shippingWeightGrams',
      title: 'Shipping weight (g)',
      type: 'number',
      description: 'Packed weight including the container. Used to calculate shipping.',
      validation: (rule) => rule.required().positive().integer(),
    }),
    defineField({
      name: 'barcode',
      title: 'Barcode (EAN/GTIN)',
      type: 'string',
    }),
    defineField({
      name: 'isActive',
      title: 'Available for sale',
      type: 'boolean',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      sku: 'sku',
      value: 'netQuantity.value',
      unit: 'netQuantity.unit',
      packType: 'packType',
      price: 'price',
      isActive: 'isActive',
    },
    prepare({ sku, value, unit, packType, price, isActive }) {
      return {
        title: `${value ?? '?'} ${unit ?? ''} ${packType ?? ''}`.trim(),
        subtitle: `${sku ?? 'No SKU'} · ₹${price ?? '?'}${isActive === false ? ' · Not for sale' : ''}`,
      }
    },
  },
})
