import { generateHex } from '@csfloat/cs2-inspect-serializer'
import type { SkinInstance } from '../data/models'
import { SKIN_DEFINITIONS } from '../data/skins'
import { definitionIndex } from './definitions'
import { npcSlots } from './npcSlots'
import { appliedArt, stickerWidth } from '../utils/stickerArt'

// Embed only public cosmetic parameters. The player, wallet, save and simulator
// instance id never belong in an inspect code. No provider scripts run in our app.
export function modelUrl(item: SkinInstance) {
  const defindex = definitionIndex[item.weapon]
  const paintindex = item.paintIndex ?? SKIN_DEFINITIONS.find(s=>s.id===item.id)?.paintIndex
  if (!defindex || paintindex === undefined) return
  const slots = npcSlots(item.weapon)
  const horizontal = stickerWidth(item) < .15 ? .52 : .39
  const hex = generateHex({
    defindex, paintindex, paintseed: item.paintSeed ?? 0,
    paintwear: item.floatValue, quality: item.statTrak ? 9 : item.souvenir ? 12 : defindex >= 500 ? 3 : 4,
    ...(item.statTrak ? { killeaterscoretype: 0, killeatervalue: 0 } : {}),
    keychains: [], variations: [],
    // The embed interprets offsets in slot space. Our local surface coordinate
    // system supports both sides, so these offsets are only a preview.
    stickers: appliedArt(item).filter(a => a.placement.side === 'front').map(({placement: p, sticker}, index) => {
      const slot = index % 4
      const origin = slots[slot] ?? { x: .5, y: .32 }
      return { stickerId: Number(sticker.id.replace('sticker-', '')), slot,
        rotation: p.rotation, offsetX: (origin.x - p.x) * horizontal, offsetY: (p.y - origin.y) * .2 }
    }),
  })
  return 'https://reskins.gg/embed/' + hex + '?volume=0&volume_button=0&hands_button=0&scenery_button=1&bg=101722&accent=f7c55d&font=inter'
}
