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

function imageFor(item: { id: string; image: string }) {
  return import.meta.env.DEV ? stickerTextureUrl(item) : catalog.imagePrefix + item.image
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
