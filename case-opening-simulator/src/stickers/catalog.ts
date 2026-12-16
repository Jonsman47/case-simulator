import { stickerBadgeUrl } from './fallbackArt'
import catalog from './catalog.generated.json'

export interface Sticker {
  id: string
  name: string
  image: string
  price: number
  rarity: string
  capsuleId: string
}

export interface StickerCapsule {
  id: string
  name: string
  image: string
  price: number
  stickers: Sticker[]
}

// Only known IDs are served by the local development and preview servers.
// Same-origin textures allow canvas pixels to be read safely.
export function stickerTextureUrl(item: { id: string }) {
  const base = import.meta.env.BASE_URL
  const url = `${base}sticker-art/${item.id}.png`
  // An absolute URL prevents AssetImage from prepending a subpath twice.
  return base !== '/' && typeof location !== 'undefined' ? new URL(url, location.origin).href : url
}

declare const __LOCAL_STICKER_ART__: string[]
const localArt = new Set(typeof __LOCAL_STICKER_ART__ === 'undefined' ? [] : __LOCAL_STICKER_ART__)
const knownImages = new Map<string, string>()

export const hasStickerArt = (id: string) => import.meta.env.DEV || localArt.has(id)

function imageFor(item: { id: string; image: string }) {
  const path = '/sticker-art/' + item.id + '.png'
  // Earlier snapshots may contain either format. Keep storage independent of the host.
  knownImages.set(catalog.imagePrefix + item.image, item.id)
  knownImages.set(path, item.id)
  return path
}

export function displayStickerImage(source: string) {
  const id = knownImages.get(source)
  if (!id) return source
  return hasStickerArt(id) ? stickerTextureUrl({ id }) : stickerBadgeUrl(id)
}

export const capsules: StickerCapsule[] = catalog.capsules.map(capsule => ({
  ...capsule,
  image: imageFor(capsule),
  stickers: capsule.stickers.map(sticker => ({
    ...sticker,
    image: imageFor(sticker),
    capsuleId: capsule.id,
  })),
})).sort((a, b) => a.price - b.price || a.name.localeCompare(b.name))

export const stickers: Sticker[] = capsules.flatMap(capsule => capsule.stickers)
