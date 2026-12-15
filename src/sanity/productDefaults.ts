// Store-wide product details entered once in Site settings > Product defaults.
// A product uses its own value when it has one and the store default otherwise,
// so editors only fill these in on products that differ.

/** Legal declarations a product needs before it can be published. HSN code is optional: it differs by oil. */
export const requiredDeclarations = [
  { field: 'manufacturerName', title: 'Manufacturer name' },
  { field: 'manufacturerAddress', title: 'Manufacturer address' },
  { field: 'countryOfOrigin', title: 'Country of origin' },
  { field: 'gstRatePercent', title: 'GST rate (%)' },
  { field: 'consumerCare', title: 'Consumer care' },
] as const

export type ProductDefaults = Partial<Record<
  | (typeof requiredDeclarations)[number]['field']
  | 'hsnCode' | 'shelfLifeMonths' | 'extractionMethod' | 'storageInstructions',
  string | number
>>

/** Published defaults only, so a half-edited Site settings draft changes nothing. */
export const PRODUCT_DEFAULTS_QUERY = `*[_id == "siteSettings"][0].productDefaults`

const filled = (value: unknown) => value !== undefined && value !== null && value !== ''

/** Required declarations that neither the product nor the store defaults provide. */
export function missingDeclarations(compliance: Record<string, unknown> | undefined, defaults: ProductDefaults | null | undefined) {
  return requiredDeclarations
    .filter(({ field }) => !filled(compliance?.[field]) && !filled(defaults?.[field]))
    .map(({ title }) => title)
}

export const USES_DEFAULT = 'Leave blank to use the store default from Site settings > Product defaults.'
