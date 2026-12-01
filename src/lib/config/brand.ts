/**
 * Brand details shown across the storefront.
 *
 * Values in [square brackets] are PLACEHOLDERS. Replace each one with a
 * confirmed figure or detail before launch: publishing invented ratings,
 * review counts or endorsements misleads customers. These move to Sanity site
 * settings once the CMS is populated.
 */
export const brand = {
  name: 'Sanjay Double Kohlu',
  legalName: 'Sanjay Double Kohlu Brand India Pvt. Ltd.',
  tagline: 'Pure Oils & Desi Ghee',
  description:
    'Kachi ghani mustard oil, cold-pressed oils and pure desi ghee, pressed the traditional way in a kohlu.',

  // PLACEHOLDERS: confirm before launch.
  rating: '[4.8]',
  reviewCount: '[X,XXX]+',
  foundedYear: '[Year]',
  supportEmail: '[support@yourdomain.com]',
  supportPhone: '[+91 XXXXX XXXXX]',
  freeShippingThreshold: 999,

  socials: [
    { label: 'Instagram', href: '#' },
    { label: 'Facebook', href: '#' },
    { label: 'YouTube', href: '#' },
  ],
} as const
