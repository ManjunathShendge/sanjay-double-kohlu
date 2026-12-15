// The column layout for the Studio sheet import. The template download, the
// column guide shown in the Studio and the importer all read from these lists,
// so a header renamed here changes everywhere at once.

export type SheetKind = 'product' | 'collection'

export interface SheetColumn {
  key: string
  header: string
  /** "new" means the cell must be filled when the row creates something new. */
  required?: 'always' | 'new'
  /** Product sheets only: product-level cells may repeat on every size row. */
  level?: 'product' | 'size'
  /** Included in the downloadable template; other columns can be added when needed. */
  inTemplate?: boolean
  /** Overrides a Site settings > Product defaults value for this product only. */
  storeDefault?: boolean
  help: string
  example: string
}

export const LIST_SEPARATOR = '|'

export const productColumns: SheetColumn[] = [
  // In the template: the details that differ for every product.
  { key: 'title', header: 'Name', required: 'always', level: 'product', inTemplate: true, example: 'White Sesame Oil',
    help: 'Product name shown to customers. Repeat it on every size row of the same product. Existing products are found by SKU, then by Name.' },
  { key: 'titleHindi', header: 'Hindi name', level: 'product', inTemplate: true, example: 'सफेद तिल का तेल', help: 'Optional. Save the file as CSV UTF-8 so Hindi text is kept.' },
  { key: 'sku', header: 'SKU', required: 'always', level: 'size', inTemplate: true, example: 'OIL-WSES-1L',
    help: 'Unique code for this size. Capital letters, numbers and hyphens. Existing sizes are matched by SKU, so never change a SKU that has been sold.' },
  { key: 'netValue', header: 'Net quantity', required: 'new', level: 'size', inTemplate: true, example: '1', help: 'Number only, exactly as printed on the pack.' },
  { key: 'netUnit', header: 'Unit', required: 'new', level: 'size', inTemplate: true, example: 'l', help: 'One of: ml, l, g, kg, pieces.' },
  { key: 'packType', header: 'Pack type', required: 'new', level: 'size', inTemplate: true, example: 'bottle', help: 'One of: bottle, jar, pouch, can, tin, box.' },
  { key: 'mrp', header: 'MRP', required: 'new', level: 'size', inTemplate: true, example: '550', help: 'Maximum retail price in rupees, including tax. Number only.' },
  { key: 'price', header: 'Selling price', required: 'new', level: 'size', inTemplate: true, example: '485', help: 'Price the customer pays, including tax. Cannot be more than MRP.' },
  { key: 'shippingWeightGrams', header: 'Shipping weight (g)', required: 'new', level: 'size', inTemplate: true, example: '1050', help: 'Packed weight in grams, whole number.' },
  { key: 'intendedUse', header: 'Intended use', required: 'new', level: 'product', inTemplate: true, example: 'food', help: 'One of: food, external, other. Confirm from the label.' },
  { key: 'collections', header: 'Collections', level: 'product', inTemplate: true, example: 'cold-pressed-oils | cooking-oils',
    help: 'Collection slugs or names separated by |. Added to the product, never removed. Collections must exist first.' },
  { key: 'shortDescription', header: 'Short description', required: 'new', level: 'product', inTemplate: true, example: 'Wood-pressed white sesame oil for cooking and tempering.', help: 'Up to 300 characters.' },
  { key: 'ingredients', header: 'Ingredients', level: 'product', inTemplate: true, example: '100% white sesame seeds', help: 'Required by FSSAI for food products.' },
  { key: 'imageUrls', header: 'Image URLs', level: 'product', inTemplate: true, example: 'https://example.com/sesame-front.jpg | https://example.com/sesame-label.jpg',
    help: 'Optional. Direct public links to JPG, PNG or WebP files, separated by |. Without one the store shows a "Photo coming soon" image. The first becomes the main image for a new product. Added to existing images, never removed. Google Drive share links do not work.' },

  // Optional: add any of these columns only when needed.
  { key: 'slug', header: 'Product slug', level: 'product', example: 'white-sesame-oil',
    help: 'Only needed to choose the web address yourself, or when two products share a name. Lowercase letters, numbers and hyphens.' },
  { key: 'label', header: 'Pack label', level: 'size', example: '1 L bottle', help: 'Display label for the size. Blank shows the net quantity, for example 1 L.' },
  { key: 'isActive', header: 'Available for sale', level: 'size', example: 'no', help: 'yes or no. Blank on a new size means yes.' },
  { key: 'listedWeightGrams', header: 'Listed weight (g)', level: 'size', example: '900', help: 'Weight stated in the price sheet, in grams.' },
  { key: 'packingCharge', header: 'Packing charge', level: 'size', example: 'included', help: 'included or unconfirmed. Blank on a new size means unconfirmed.' },
  { key: 'barcode', header: 'Barcode', level: 'size', example: '8901234567890', help: 'EAN/GTIN. Format the column as Text in Excel so long numbers are not rounded.' },
  { key: 'variety', header: 'Variety', level: 'product', example: 'Gurbandi', help: 'For example Gurbandi or Mamra.' },
  { key: 'description', header: 'Full description', level: 'product', example: 'First paragraph.\n\nSecond paragraph.', help: 'Plain text. Leave a blank line between paragraphs. Replaces the current description.' },
  { key: 'highlights', header: 'Highlights', level: 'product', example: 'Wood pressed | No preservatives', help: 'Short selling points separated by |. Replaces the current list.' },
  { key: 'usageInstructions', header: 'How to use', level: 'product', example: 'Use for cooking, tempering and dressings.', help: 'How to use the product.' },
  { key: 'certifications', header: 'Certifications', level: 'product', example: 'FSSAI', help: 'Separated by |. Replaces the current list.' },
  { key: 'imageAlt', header: 'Image alt text', level: 'product', example: 'White sesame oil 1 L bottle', help: 'Describes the images for screen readers. If blank, the Name is used.' },
  { key: 'deliveryZones', header: 'Delivery zones', level: 'product', example: 'East Delhi',
    help: 'Zone names separated by |. Added to the product, never removed. Leave out to deliver everywhere the store delivers.' },
  { key: 'metaTitle', header: 'Meta title', level: 'product', example: 'White Sesame Oil, Wood Pressed', help: 'For search results. About 60 characters.' },
  { key: 'metaDescription', header: 'Meta description', level: 'product', example: 'Buy wood-pressed white sesame oil online.', help: 'For search results. About 160 characters.' },

  // Optional overrides of Site settings > Product defaults, for products that differ.
  { key: 'extractionMethod', header: 'Extraction method', level: 'product', storeDefault: true, example: 'cold-pressed', help: 'One of: cold-pressed, wood-pressed, expeller-pressed, refined.' },
  { key: 'storageInstructions', header: 'Storage instructions', level: 'product', storeDefault: true, example: 'Refrigerate after opening.', help: 'How to store the product.' },
  { key: 'manufacturerName', header: 'Manufacturer name', level: 'product', storeDefault: true, example: 'Another Packer Pvt Ltd', help: 'Manufacturer, packer or importer.' },
  { key: 'manufacturerAddress', header: 'Manufacturer address', level: 'product', storeDefault: true, example: 'Plot 4, Industrial Area, Delhi 110020', help: 'Full address.' },
  { key: 'countryOfOrigin', header: 'Country of origin', level: 'product', storeDefault: true, example: 'India', help: 'Country of origin.' },
  { key: 'fssaiLicenseNumber', header: 'FSSAI licence number', level: 'product', storeDefault: true, example: '12345678901234', help: '14 digits. Format the column as Text in Excel.' },
  { key: 'hsnCode', header: 'HSN code', level: 'product', storeDefault: true, example: '0405', help: 'Printed on GST invoices, for example 0405 for ghee.' },
  { key: 'gstRatePercent', header: 'GST rate (%)', level: 'product', storeDefault: true, example: '12', help: 'One of: 0, 5, 12, 18, 28.' },
  { key: 'shelfLifeMonths', header: 'Shelf life (months)', level: 'product', storeDefault: true, example: '6', help: 'Best before, in whole months from packing.' },
  { key: 'consumerCare', header: 'Consumer care', level: 'product', storeDefault: true, example: 'Name, address, +91 98765 43210, care@example.com', help: 'Name, address, phone and email for complaints.' },
]

export const collectionColumns: SheetColumn[] = [
  { key: 'title', header: 'Name', required: 'always', inTemplate: true, example: 'Cold Pressed Oils', help: 'Collection name shown to customers. Existing collections are found by Name.' },
  { key: 'kind', header: 'Collection type', inTemplate: true, example: 'category', help: 'One of: category, need, campaign. Blank on a new collection means category.' },
  { key: 'description', header: 'Description', inTemplate: true, example: 'Oils pressed slowly to keep their natural aroma.', help: 'Shown at the top of the collection page.' },
  { key: 'imageUrl', header: 'Image URL', inTemplate: true, example: 'https://example.com/cold-pressed.jpg', help: 'Direct public link to a JPG, PNG or WebP file. Replaces the current image.' },
  { key: 'sortOrder', header: 'Menu position', inTemplate: true, example: '10', help: 'Lower numbers appear first. Blank on a new collection means 100.' },

  { key: 'slug', header: 'Collection slug', example: 'cold-pressed-oils',
    help: 'Only needed to choose the web address yourself. Lowercase letters, numbers and hyphens. "all" is reserved.' },
  { key: 'imageAlt', header: 'Image alt text', example: 'Bottles of cold pressed oil', help: 'If blank, the Name is used.' },
  { key: 'showInNavigation', header: 'Show in navigation', example: 'no', help: 'yes or no. Blank on a new collection means yes.' },
  { key: 'metaTitle', header: 'Meta title', example: 'Cold Pressed Oils', help: 'For search results. About 60 characters.' },
  { key: 'metaDescription', header: 'Meta description', example: 'Shop cold pressed oils online.', help: 'For search results. About 160 characters.' },
]

export const sheetColumns: Record<SheetKind, SheetColumn[]> = { product: productColumns, collection: collectionColumns }

export const templateColumns = (kind: SheetKind) => sheetColumns[kind].filter((column) => column.inTemplate)

/** Lowercase, letters and digits only, so "GST rate %" and "gst rate (%)" match. */
export function normalizeHeader(header: string) {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '')
}
