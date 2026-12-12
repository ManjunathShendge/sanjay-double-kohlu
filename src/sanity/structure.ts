import type { StructureResolver } from 'sanity/structure'

import { apiVersion } from './env'

// The Studio sidebar. Site settings opens a single fixed document.
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Store')
    .items([
      S.listItem()
        .title('Site settings')
        .id('siteSettings')
        .child(S.document().schemaType('siteSettings').documentId('siteSettings')),
      S.listItem()
        .title('Delivery areas')
        .id('deliverySettings')
        .child(S.document().schemaType('deliverySettings').documentId('deliverySettings')),
      S.documentTypeListItem('deliveryZone').title('Delivery zones'),
      S.documentTypeListItem('location').title('Locations'),
      S.divider(),
      S.documentTypeListItem('product').title('Products'),
      S.listItem()
        .id('products-needing-review')
        .title('Products needing use confirmation')
        .child(
          S.documentList()
            .title('Products needing use confirmation')
            .schemaType('product')
            .apiVersion(apiVersion)
            .filter('_type == "product" && (!defined(intendedUse) || intendedUse == "unconfirmed")'),
        ),
      S.documentTypeListItem('collection').title('Collections'),
      S.divider(),
      S.documentTypeListItem('post').title('Blog posts'),
      S.documentTypeListItem('page').title('Pages'),
      S.documentTypeListItem('faq').title('FAQs'),
    ])
