import { Box } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import type { SkinInstance } from '../data/models'
import { SkinArtwork } from '../components/SkinArtwork'
import { craftPremium } from './economy'

const Inspector = lazy(() => import('./Inspector'))

export function InspectButton({ item, editable = false, thumbnail = false }: {
  item: SkinInstance; editable?: boolean; thumbnail?: boolean
}) {
  const [open, setOpen] = useState(false)
  const count = item.appliedStickers?.length ?? 0
  return <>
    <button className={thumbnail ? 'group block w-20 shrink-0 text-xs text-cs-muted hover:text-rarity-special' :
      'mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-rarity-special/40 bg-rarity-special/10 px-2 py-2.5 text-sm font-semibold text-rarity-special hover:bg-rarity-special/20'}
      title={'Inspect ' + item.weapon + ' | ' + item.finish + (count ? ' · ' + count + ' stickers · +$' + craftPremium(item).toFixed(2) : '')}
      onClick={() => setOpen(true)} type="button">
      {thumbnail && <span className="block h-12 w-full"><SkinArtwork item={item}/></span>}
      <Box size={thumbnail ? 13 : 17} className="inline"/> {thumbnail ? '3D' : 'Inspect in 3D'}{!thumbnail && editable ? ' & customize' : ''}
    </button>
    {open && <Suspense fallback={<span role="status">Loading studio…</span>}>
      <Inspector item={item} editable={editable} close={() => setOpen(false)} />
    </Suspense>}
  </>
}
