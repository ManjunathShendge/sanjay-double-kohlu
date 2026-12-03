# Extensible catalog architecture

## Scope and current status

The store must support new products, collections, pack sizes and bundles without
creating a new React page for each item. The premium visual system stays shared.

Sanity now supplies the published products and collections used by the homepage
product grid, shared collection/product templates, navigation, cart and sitemap.
The adapter preserves document IDs, collection references and variant SKUs.
Only explicitly active variants with a valid price, pack label and confirmed
intended use are purchasable. Missing photos use the existing empty-image state.
Empty datasets show empty collections; CMS failures never display fixtures.

The current listing UI filters a compact published snapshot locally. Reads are
bounded to 500 products and 200 collections and fail explicitly above that size.
Server pagination remains required for larger catalogs. Static fixtures are kept
for development reference but are not selected by storefront routes or cart code.

Cart and checkout mutations fetch prices uncached from the published API. The
checkout remains a preview: payment, order creation, inventory reservations and
customer accounts are not implemented. On 2026-12-03, authenticated verification
confirmed eight inactive product drafts. A temporary collection passed draft
isolation, publish/update/unpublish, new-route and sitemap checks through the
local production server and timed cache refresh. Test records were removed.
Hosted webhook delivery, browser live updates and publication of reviewed product
content remain pending. The remaining sections record the longer-term target model.

## Content model

| Entity | Responsibility |
| --- | --- |
| Product | Stable ID, unique slug, name, optional Hindi name, description, images, applicable details, collections and variants |
| Variant | Stable SKU, explicit display label, quantity/unit when applicable, pack type, price, optional displayed MRP, image override and active status |
| Collection | Stable ID, unique slug, name, description, hero image, category/need/campaign classification, navigation visibility and order |
| Bundle contents | Referenced products, validated variant SKUs and quantities |
| Catalog settings | Shop All heading, introduction, hero image and curated collection references |

Keep the existing product-to-collection references as the membership source of
truth. A product can belong to several collections. Do not also maintain a second
editable product list inside each collection. Add explicit featured references
only where editorial ordering is needed, with its purpose clearly distinguished.

Retain existing fields and IDs when extending schemas. Add variant labels and
count-based units for packs where volume or weight is not the selling measure;
do not force gift boxes into a litre/kilogram selector. Oil extraction fields and
food declarations must be conditional on the relevant product classification.
New product families should be content records, not hardcoded TypeScript unions.

## Application boundary

Sanity queries -> catalog adapter -> shared catalog view models -> page templates.

Use the same view-model shape for static fixtures and eventual Sanity reads:
products contain `variants[]` and collection IDs rather than `prices.litre` and
`prices.kilogram`. The adapter supplies formatted labels and fallback images;
components must never depend on a slug-specific presentation map or synthesize SKUs.
Fixtures remain explicitly selected during static development; a CMS failure must
not silently display demo products in production.

Product cards show the default active variant price, or a clearly labelled
starting price when several variants differ. Quick view and product detail share
the same variant selector. Sorting and price filtering use the same documented
price basis. Mixed-product collections have no global litre/kilogram assumption.

## Routes and discovery

- `/collections/all`: all published catalog products using the shared listing.
- `/collections/[slug]`: one reusable collection template for every collection.
- `/products/[slug]`: one reusable detail template for every product.
- `/search`: the same product cards and catalog query boundary.

Reserve the collection slug `all`. Unknown slugs return 404; a valid collection
with no products gets an intentional empty state. Derive filter values, counts,
navigation and sitemap entries from content. Store search, filter, sort and page
state in URL parameters. Add bounded queries and pagination before live catalog
integration rather than downloading the entire dataset to filter in the browser.

Publishing must invalidate affected catalog pages and navigation through the
existing cache boundary. Newly published slugs must be routable without a manual
code change or a fixed list of build-time slugs. Drafts remain in authenticated
preview. Verify these behaviors during integration, including empty/error states.

## Transactional data

Stock, reservations, customer accounts, carts, orders, payments and fulfilment
belong in the future application database. Join inventory to variants by stable
SKU. Checkout revalidates active status, price and stock server-side. Orders store
item and price snapshots so later catalog edits do not change order history.

## Next implementation milestone

Build the reusable **collection detail page** at `/collections/[slug]` and refactor
Shop All to use its generic listing components as part of that milestone. Follow
with the reusable product detail page at `/products/[slug]`.

Acceptance checks: add a new collection without changing JSX; add a product with
500 g and 1 kg variants; add a product with a count-based pack; place one product
in multiple collections; handle missing images, no reviews, no matching results,
inactive variants and unknown slugs. No invented stock, ratings or discount data.

## Frontend cart and checkout preview

The storefront now has reusable `/cart`, `/checkout`, and `/order-confirmation`
routes for frontend preview behavior. Cart lines are identified by variant SKU;
the fixture catalog resolves names, prices, variant labels and images. The
browser stores only a versioned list of SKU/quantity pairs in localStorage.
Personal checkout values remain in React memory and are not persisted or sent.

The cart provider derives header counts, line totals and the merchandise subtotal
from integer paise. It retains unknown or inactive stored SKUs as visible
unavailable cart lines, while rejecting those SKUs in purchase actions. The
checkout preview creates an in-memory snapshot before navigation, but does not
clear the cart or create an order. Database-backed carts, server price
revalidation, inventory, shipping, taxes, payment and order creation remain
future backend work.
