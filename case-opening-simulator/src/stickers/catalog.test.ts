import { stickerBadgeSvg } from './fallbackArt'
import { describe, expect, it } from 'vitest'
import { capsules, displayStickerImage, stickers, stickerTextureUrl } from './catalog'
import { definitionIndex } from './definitions'
import { npcSlots } from './npcSlots'
import generated from './catalog.generated.json'

describe('Sticker capsule import', () => {
  it('uses a distinct safe offline marker for each catalog sticker', () => {
    const badges = stickers.map(sticker => stickerBadgeSvg(sticker.id))
    expect(new Set(badges).size).toBe(stickers.length)
    expect(stickerBadgeSvg('sticker-34')).toContain('>34</text>')
    expect(stickerBadgeSvg('sticker-<script>')).not.toContain('<script>')
  })

  it('retains the complete selected pools, distinct market IDs and positive cent prices', () => {
    expect(capsules).toHaveLength(57)
    expect(stickers).toHaveLength(1196)
    const items = [...capsules, ...stickers]
    expect(new Set(items.map(item => item.id)).size).toBe(items.length)
    expect(items.every(({ price }) => price > 0 && Math.round(price * 100) / 100 === price)).toBe(true)
    expect(capsules.every(capsule => capsule.stickers.length &&
      capsule.stickers.every(sticker => sticker.capsuleId === capsule.id))).toBe(true)
    expect(new Set(stickers.map(item => item.rarity))).toEqual(
      new Set(['High Grade', 'Remarkable', 'Exotic', 'Extraordinary']),
    )
  })

  it('keeps stickers and finishes in the correct pools', () => {
    const second = capsules.find(capsule => capsule.name === 'Sticker Capsule 2')!
    expect(second.stickers).toHaveLength(16)
    expect(second.stickers).toContainEqual(expect.objectContaining({
      id: 'sticker-37', name: 'Crown (Foil)', rarity: 'Exotic',
    }))
    const legends = capsules.find(capsule => capsule.id === 'crate-4015')!
    expect(legends.stickers).toHaveLength(17)
    expect(legends.stickers).toContainEqual(expect.objectContaining({
      id: 'sticker-76', name: 'Titan (Holo) | Katowice 2014', rarity: 'Remarkable',
    }))
    expect(capsules.find(capsule => capsule.id === 'crate-4847')?.stickers).toHaveLength(65)
  })

  it('preserves unique, fixed artwork references for local textures and hosted images', () => {
    const entries = generated.capsules.flatMap(capsule => [capsule, ...capsule.stickers])
    expect(generated.imagePrefix).toMatch(/^https:\/\/community\.akamai\.steamstatic\.com\/economy\/image\//)
    expect(generated.capsules.every(capsule => /^[\w-]+\/256x256$/.test(capsule.image) &&
      capsule.stickers.every(sticker => /^[\w-]+$/.test(sticker.image)))).toBe(true)
    expect(new Set(entries.map(item => item.image)).size).toBe(entries.length)
    for (const entry of entries) {
      expect(displayStickerImage(generated.imagePrefix + entry.image)).toBe(stickerTextureUrl(entry))
      expect(displayStickerImage('/sticker-art/' + entry.id + '.png')).toBe(stickerTextureUrl(entry))
    }
    expect(displayStickerImage('/assets/other.png')).toBe('/assets/other.png')
    expect(stickerTextureUrl({ id: 'sticker-37' })).toMatch(/\/sticker-art\/sticker-37\.png$/)
  })

  it('gives every compatible catalog family five separated sticker centers', () => {
    for (const [weapon, id] of Object.entries(definitionIndex)) {
      const points = npcSlots(weapon)
      expect(points, weapon).toHaveLength(id < 500 ? 5 : 0)
      for (const [i, { x, y }] of points.entries()) {
        expect(x > 0 && x < 1 && y > 0 && y < 1).toBe(true)
        for (const other of points.slice(i + 1)) {
          expect(Math.hypot(x - other.x, (y - other.y) * 0.45), weapon).toBeGreaterThan(0.078)
        }
      }
    }
    expect(npcSlots('unknown')).toEqual([])
  })
})
