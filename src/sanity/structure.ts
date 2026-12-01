import type { StructureResolver } from 'sanity/structure'

// The Studio sidebar. Site settings opens a single fixed document.
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Store')
    .items([
      S.listItem()
        .title('Site settings')
        .id('siteSettings')
        .child(S.document().schemaType('siteSettings').documentId('siteSettings')),
      S.divider(),
      S.documentTypeListItem('product').title('Products'),
      S.documentTypeListItem('collection').title('Collections'),
      S.divider(),
      S.documentTypeListItem('post').title('Blog posts'),
      S.documentTypeListItem('page').title('Pages'),
      S.documentTypeListItem('faq').title('FAQs'),
    ])
