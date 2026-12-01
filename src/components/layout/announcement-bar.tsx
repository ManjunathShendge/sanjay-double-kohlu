import { Droplets, MapPin, Truck } from 'lucide-react'

import { brand } from '@/lib/config/brand'

const items = [
  { icon: Truck, text: `Free delivery on orders over ₹${brand.freeShippingThreshold}` },
  { icon: Droplets, text: 'Kachi ghani, kohlu-pressed' },
  { icon: MapPin, text: 'Delivering across India' },
]

export function AnnouncementBar() {
  return (
    <div className="bg-forest text-white">
      <ul className="mx-auto flex h-9 max-w-7xl items-center justify-center gap-6 px-6 text-xs font-medium tracking-wide">
        {items.map(({ icon: Icon, text }, i) => (
          <li key={text} className={i === 0 ? 'flex items-center gap-2' : 'hidden items-center gap-2 sm:flex'}>
            <Icon aria-hidden className="size-3.5 text-honey" />
            {text}
          </li>
        ))}
      </ul>
    </div>
  )
}
