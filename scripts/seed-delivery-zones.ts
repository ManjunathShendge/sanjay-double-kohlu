import { getCliClient } from 'sanity/cli'

import { apiVersion } from '../src/sanity/env'

/**
 * One-time import of the serviceable pincodes the store supplied (Delhi NCR Pin codes.xlsx,
 * 236 unique pincodes), so they can be edited under Studio > Delivery zones.
 * Also sets Delivery areas to "only listed pincodes". Existing documents are never
 * overwritten. Add --apply to write.
 */
const pincodes = [
  '110001, 110002, 110003, 110004, 110005, 110006, 110007, 110008, 110009, 110010, 110011, 110012, 110013, 110014, 110015, 110016, 110017, 110018, 110019, 110020, 110021, 110022, 110023, 110024, 110025, 110026, 110027, 110028, 110029, 110030, 110031, 110032, 110033, 110034, 110035, 110036, 110037, 110038, 110039, 110040, 110041, 110042, 110043, 110044, 110045, 110046, 110047, 110048, 110049, 110051, 110052, 110053, 110054, 110055, 110056, 110057, 110058, 110059, 110060, 110061, 110062, 110063, 110064, 110065, 110066, 110067, 110068, 110069, 110070, 110071, 110072, 110073, 110074, 110075, 110076, 110077, 110078, 110080, 110081, 110082, 110083, 110084, 110085, 110086, 110087, 110088, 110089, 110090, 110091, 110092, 110093, 110094, 110095, 110096, 110097, 110099, 110102, 110106, 110110, 110119, 110124, 110151, 110195',
  '121001, 121002, 121003, 121004, 121005, 121006, 121007, 121008, 121009, 121010, 121012, 121013, 121014, 121015, 121101, 121102, 121103, 121105, 121106, 121107, 121999',
  '122001, 122002, 122003, 122004, 122005, 122006, 122007, 122008, 122009, 122010, 122011, 122012, 122015, 122016, 122017, 122018, 122051, 122052, 122098, 122101, 122102, 122103, 122104, 122105, 122107, 122108, 122413, 122414, 122502, 122503, 122504, 122505, 122506, 122508, 122998, 122999',
  '123035, 123101, 123102, 123103, 123106, 123110, 123301, 123302, 123303, 123304, 123401, 123411, 123412, 123501',
  '201001, 201002, 201003, 201004, 201005, 201006, 201007, 201008, 201009, 201010, 201011, 201012, 201013, 201014, 201015, 201016, 201017, 201018, 201019, 201020, 201021, 201022, 201102, 201103, 201201, 201204, 201206, 201301, 201302, 201303, 201304, 201305, 201306, 201307, 201308, 201309, 201310, 201311, 201312, 201313, 201314, 201315, 201316, 201317, 201318, 201319, 201320',
  '203135, 203141, 203155, 203201, 203202, 203203, 203207, 203209',
  '245101, 245201, 245205, 245207, 245208, 245301, 245304',
].join('\n')

async function main() {
  const apply = process.argv.includes('--apply')
  const client = getCliClient({ apiVersion }).withConfig({ useCdn: false, perspective: 'raw' })
  if (!client.config().token) throw new Error('Run npm exec -- sanity login, then retry.')
  const existing = new Set(await client.fetch<string[]>('*[_id in $ids]._id', { ids: ['deliveryZone-delhi-ncr', 'deliverySettings'] }))
  console.log(`${apply ? 'Creating' : 'Dry run, would create'}: ${[
    existing.has('deliveryZone-delhi-ncr') ? null : 'Delhi NCR zone (236 pincodes)',
    existing.has('deliverySettings') ? null : 'Delivery areas (only listed pincodes)',
  ].filter(Boolean).join(', ') || 'nothing'}`)
  if (!apply) return
  await client.transaction()
    .createIfNotExists({ _id: 'deliveryZone-delhi-ncr', _type: 'deliveryZone', name: 'Delhi NCR', pincodes })
    .createIfNotExists({ _id: 'deliverySettings', _type: 'deliverySettings', coverage: 'listed' })
    .commit()
  console.log('Published. Edit them in Studio: Delivery zones and Delivery areas.')
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Delivery zone import failed.')
  process.exitCode = 1
})
