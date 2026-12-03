import sheet from './product-sheet.json'

export interface ExistingSheetProduct {
  _id: string
  slug: string | null
  skus: string[] | null
}

/** Never replace an editor's draft or an existing published product. */
export function planProductSheetImport(existing: ExistingSheetProduct[]) {
  return productSheetDrafts().filter((draft) => {
    const matches = existing.filter((product) => product.slug === draft.slug.current)
    const documentIds = new Set(matches.map((product) => product._id.replace(/^drafts\./, '')))
    if (documentIds.size > 1) throw new Error(`Multiple products use slug ${draft.slug.current}; resolve them before importing.`)
    const conflict = existing.find((product) => product.slug !== draft.slug.current &&
      product.skus?.some((sku) => draft.variants.some((variant) => variant.sku === sku)))
    if (conflict) throw new Error(`SKU conflict for ${draft.title}; no products were written.`)
    return matches.length === 0
  })
}

// Kept separate from the demo storefront catalog. These are incomplete drafts,
// not sale-ready records: never invent MRP, pack type, photos or legal details.
export function productSheetDrafts() {
  return sheet.products.map((row) => ({
    _type: 'product' as const,
    kind: 'single' as const,
    title: row.title,
    titleHindi: row.titleHindi,
    ...('variety' in row ? { variety: row.variety } : {}),
    slug: { _type: 'slug' as const, current: row.slug },
    intendedUse: 'unconfirmed' as const,
    extractionMethod: 'wood-pressed' as const,
    catalogSource: { reference: sheet.reference, notes: sheet.notes },
    variants: [
      {
        _type: 'productVariant' as const,
        _key: 'one-litre',
        sku: `${row.skuPrefix}-1L`,
        netQuantity: { value: 1, unit: 'l' as const },
        listedWeightGrams: 900,
        price: row.litrePrice,
        packingCharge: 'unconfirmed' as const,
        isActive: false,
      },
      {
        _type: 'productVariant' as const,
        _key: 'one-kilogram',
        sku: `${row.skuPrefix}-1KG`,
        netQuantity: { value: 1, unit: 'kg' as const },
        listedWeightGrams: 1000,
        price: row.kilogramPrice,
        packingCharge: 'included' as const,
        isActive: false,
      },
    ],
  }))
}
