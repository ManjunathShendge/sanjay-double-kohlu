/** A branch or delivery point, edited in Studio > Locations. */
export interface Branch {
  id: string
  name: string
  area: string
  pincode: string
  addresses: string[]
  mapsUrl: string
  /** The location's own hours, or the store hours from Site settings. */
  hours: string | null
  deliveryPoint: boolean
  featured: boolean
}
