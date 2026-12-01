import { defineField, defineType } from 'sanity'

// One line inside a bundle, such as a taster pack or gift hamper.
export const bundleItem = defineType({
  name: 'bundleItem',
  title: 'Bundle item',
  type: 'object',
  fields: [
    defineField({
      name: 'product',
      title: 'Product',
      type: 'reference',
      to: [{ type: 'product' }],
      options: { filter: 'kind == "single"' },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'sku',
      title: 'Variant SKU',
      type: 'string',
      description: 'SKU of the chosen size. Bundle stock is calculated from this variant.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'quantity',
      title: 'Quantity',
      type: 'number',
      initialValue: 1,
      validation: (rule) => rule.required().integer().min(1),
    }),
  ],
  preview: {
    select: { title: 'product.title', sku: 'sku', quantity: 'quantity' },
    prepare: ({ title, sku, quantity }) => ({
      title: `${quantity ?? 1} × ${title ?? 'Product'}`,
      subtitle: sku,
    }),
  },
})
