import { getCliClient } from 'sanity/cli'

import { apiVersion } from '../src/sanity/env'

/**
 * One-time import of the branch list the store supplied, so it can be edited under
 * Studio > Locations. Existing locations are never overwritten. Add --apply to write.
 */
const branches = [
  {
    id: 'vishwas-nagar', name: 'Vishwas Nagar', area: 'Shahdara', pincode: '110032',
    addresses: ['2650, Mahavir Block, Main Pandav Road, Bholanath Nagar, Shahdara, Delhi-110032'],
    mapsUrl: 'https://maps.app.goo.gl/vF4Qm4AtParGtxPx8', deliveryPoint: false,
  },
  {
    id: 'seema-puri', name: 'Seema Puri Bus Depot', area: 'Dilshad Colony', pincode: '110095',
    addresses: ['F-196, Dilshad Colony, Behind Seema Puri Bus Depot, Near J.P. Memorial Hospital, Delhi-110095'],
    mapsUrl: 'https://maps.app.goo.gl/ig2tVbPXMdVn6wLu9', deliveryPoint: false,
  },
  {
    id: 'brahmpuri', name: 'Brahmpuri', area: 'Main Brahmpuri Road', pincode: '110053',
    addresses: ['J-1, Gali No. 11, Main Brahmpuri Road, Delhi-110053'],
    mapsUrl: 'https://maps.app.goo.gl/7QVA2jgtriAD4uP48', deliveryPoint: false,
  },
  {
    id: 'bawana', name: 'Bawana', area: 'DSIIDC Industrial Area', pincode: '110039',
    addresses: [
      'Plot No. D129, Pocket G, Sector-2, DSIIDC Indl. Area, Bawana, Delhi-110039',
      'Plot No. 35, Pocket G, Sector-2, DSIIDC Indl. Area, Bawana, Delhi-110039',
    ],
    mapsUrl: 'https://maps.app.goo.gl/cP9xSyFDXg27z1iE9', deliveryPoint: false,
  },
  {
    id: 'mayur-vihar', name: 'Mayur Vihar Phase-3', area: 'New Kondli', pincode: '110096',
    addresses: ['A-1/164-165, Ground Floor, New Kondli, Mayur Vihar Phase-3, Delhi-110096'],
    mapsUrl: 'https://maps.app.goo.gl/ywbfS8EaKDgVhsw4A', deliveryPoint: false,
  },
  {
    id: 'shahdara', name: 'Shahdara', area: 'Mahavir Block', pincode: '110032',
    addresses: ['4/1932 Mahavir Block, Gali No. 3, Main Pandav Road, Shahdara, Delhi-110032'],
    mapsUrl: 'https://maps.app.goo.gl/fLqMog7EDRTMavjf9', deliveryPoint: true,
  },
  {
    id: 'tri-nagar', name: 'Tri Nagar, Kanhiya Nagar', area: 'Ganesh Pura', pincode: '110035',
    addresses: ['1955/149, Ganesh Pura Main Road, Kanhiya Nagar, Tri Nagar, New Delhi-110035'],
    mapsUrl: 'https://maps.app.goo.gl/dW9jkxaMjVVMh7he8', deliveryPoint: false,
  },
] as const

// The main address, the free home delivery point, and a west Delhi branch for spread.
const featured = new Set(['vishwas-nagar', 'shahdara', 'tri-nagar'])

async function main() {
  const apply = process.argv.includes('--apply')
  const client = getCliClient({ apiVersion }).withConfig({ useCdn: false, perspective: 'raw' })
  if (!client.config().token) throw new Error('Run npm exec -- sanity login, then retry.')
  const ids = branches.map((branch) => `location-${branch.id}`)
  const existing = new Set(await client.fetch<string[]>('*[_id in $ids]._id', { ids }))
  const missing = branches.filter((branch) => !existing.has(`location-${branch.id}`))
  console.log(`${apply ? 'Creating' : 'Dry run, would create'}: ${missing.map((branch) => branch.name).join(', ') || 'nothing'}`)
  if (!apply || !missing.length) return
  let transaction = client.transaction()
  branches.forEach((branch, index) => {
    if (existing.has(`location-${branch.id}`)) return
    transaction = transaction.createIfNotExists({
      _id: `location-${branch.id}`, _type: 'location', name: branch.name, area: branch.area, addresses: [...branch.addresses],
      pincode: branch.pincode, mapsUrl: branch.mapsUrl, deliveryPoint: branch.deliveryPoint, featured: featured.has(branch.id), sortOrder: (index + 1) * 10,
    })
  })
  await transaction.commit()
  console.log('Published. Edit them in Studio: Locations.')
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Locations import failed.')
  process.exitCode = 1
})
