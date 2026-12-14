import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Each tournament logo is a single tradable item, even if several capsules can
// award it. Select non-overlapping complete pools so it has one stable owner.
const selected = [
  4007, 4012, 4014, 4015, 4016, 4020, 4021, 4030, 4086, 4090, 4109,
  4156, 4183, 4184, 4185, 4205, 4254, 4282, 4283, 4323, 4391, 4404,
  4405, 4456, 4470, 4477, 4533, 4547, 4584, 4597, 4599, 4616, 4654,
  4670, 4694, 4743, 4744, 4745, 4746, 4782, 4784, 4789, 4804, 4832,
  4847, 4857, 4879, 4890, 4905, 4923, 4964, 5117, 5216, 7011, 7013,
  7015, 7017,
]
const root = fileURLToPath(new URL('../', import.meta.url))
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const api = join(root, read(join(root, 'asset-import.config.json')).sourceFolder)
const crates = read(join(api, 'crates.json')).filter(crate => selected.includes(Number(crate.def_index)))
const stickers = new Map(read(join(api, 'stickers.json')).map(sticker => [sticker.id, sticker]))
const priceFolder = process.argv[2]
const [csfloat, buff, skinport] = await Promise.all(['csfloat', 'buff163', 'skinport'].map(async source => {
  if (priceFolder) return read(join(priceFolder, `sticker-prices-${source}.json`))
  const response = await fetch(`https://prices.csgotrader.app/latest/${source}.json`, { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error(`${source} returned HTTP ${response.status}`)
  return response.json()
}))

function price(name) {
  const asks = [csfloat[name]?.starting_at?.price, buff[name]?.starting_at?.price, skinport[name]?.starting_at]
    .filter(value => Number.isFinite(value) && value > 0)
    .sort((a, b) => a - b)
  if (!asks.length) throw new Error(`Missing reference price for ${name}`)
  return asks.length === 3 ? asks[1] : asks[0]
}

const imagePrefix = 'https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJ'
const ids = new Set()
function describe(item, marketName) {
  if (!item.image?.startsWith(imagePrefix) || ids.has(item.id)) throw new Error(`Check source for ${item.id}`)
  ids.add(item.id)
  // Only capsule cards need Steam's thumbnail variant. The sticker texture
  // references retain their full source resolution for inspection.
  const image = item.image.slice(imagePrefix.length) + (item.type === 'Sticker Capsule' ? '/256x256' : '')
  return { id: item.id, name: item.name, image, price: price(marketName) }
}
if (crates.length !== selected.length) throw new Error('Missing capsule in the configured CSGO-API snapshot')
const capsules = crates.map(crate => {
  if (crate.type !== 'Sticker Capsule' || !crate.contains.length || crate.contains_rare.length) {
    throw new Error(`Check pool for ${crate.id}`)
  }
  return {
    ...describe(crate, crate.market_hash_name),
    stickers: crate.contains.map(item => ({
      ...describe(item, stickers.get(item.id)?.market_hash_name),
      rarity: item.rarity.name,
    })),
  }
})
const snapshot = { imagePrefix, capsules }
writeFileSync(join(root, 'src/stickers/catalog.generated.json'), JSON.stringify(snapshot, null, 2) + '\n')
console.log(`${capsules.length} complete capsules · ${ids.size - capsules.length} distinct stickers`)
