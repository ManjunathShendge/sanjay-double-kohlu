export interface Variant { sku: string; label: string; price: number; mrp?: number; active: boolean }
export interface Product { id: string; slug: string; name: string; hindiName?: string; note?: string; image?: { src: string; alt: string }; collectionIds: string[]; variants: Variant[] }
export interface Collection { id: string; slug: string; title: string; description: string; image?: { src: string; alt: string } }
export interface Catalog { products: Product[]; collections: Collection[]; total: number; page: number; pages: number }
export interface Cart { items: { sku: string; quantity: number; product: Product | null; variant: Variant | null; available: boolean }[]; lines: {sku: string; quantity: number}[]; subtotalMinor: number; shippingMinor: number; totalMinor: number; couponError: string | null; deductions: { name: string; amountMinor: number }[] }
export interface Customer { fullName: string; email: string; phone: string; addressLine1: string; addressLine2: string; city: string; state: string; postalCode: string; country: string; deliveryNote: string }
export interface Address extends Customer { id: string; isDefault: boolean }
export interface Profile { addresses: Address[]; wishlist: string[]; marketingConsent: boolean; notificationsReadAt: string | null }
export interface Order { orderNumber: string; status: string; fulfilment: string; totalMinor: number; createdAt: string; updatedAt?: string; expectedOn?: string | null; revisedOn?: string | null }
export interface OrderDetail extends Order { fullName: string; address: Customer; shipment: { courier: string | null; trackingNumber: string | null; trackingUrl: string | null }; delivery: OrderDelivery; items: { sku: string; productName: string; productSlug: string | null; variantLabel: string; quantity: number; lineTotalMinor: number }[]; subtotalMinor: number; shippingMinor: number; offers: { name: string; amountMinor: number }[]; paymentMethod?: 'online'|'cod'; cashCollected?: boolean }
export interface Review { id: string; name: string; rating: number; body: string; createdAt: string }
export interface RichBlock { _key?: string; _type: string; style?: string; listItem?: string; children?: { text?: string; marks?: string[] }[]; markDefs?: { _key: string; _type: string; href?: string }[]; asset?: { _ref?: string }; alt?: string }
export interface Article { _id: string; title: string; slug: string; excerpt?: string; body?: RichBlock[]; publishedAt?: string }
export interface Settings { announcement: string | null; supportEmail: string | null; phoneNumbers: string[]; whatsappNumber: string | null; address: string | null; businessHours: string | null; policies: { title: string; slug: string }[] }
export const emptyCustomer: Customer = { fullName: '', email: '', phone: '', addressLine1: '', addressLine2: '', city: '', state: '', postalCode: '', country: 'India', deliveryNote: '' };
export const money = (minor: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(minor / 100);
/** Delivery dates are YYYY-MM-DD (India). The person is shared only while out for delivery. */
export interface OrderDelivery { expectedOn: string | null; revisedOn: string | null; deliveryPerson: string | null; deliveryPersonPhone: string | null; deliveredAt: string | null }
/** The steps a paid order moves through, in order. */
export const DELIVERY_STEPS = ['ordered', 'packing', 'packed', 'out_for_delivery', 'delivered'] as const;
/** "Tue, 15 Dec" for a YYYY-MM-DD date. */
export const deliveryDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
export const label = (value: string) => value.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase());
