import { Box, Sticker } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import type { SkinInstance } from '../data/models'
import { useGame } from '../hooks/useGame'
import { AssetImage } from '../components/AssetImage'
import { SkinArtwork } from '../components/SkinArtwork'
import { canCraft, craftPremium } from './economy'
import { Dialog } from './Dialog'

const Inspector = lazy(() => import('./Inspector'))

function ChooseSkin({ copy, close, onCrafted }: { onCrafted?: (skin: SkinInstance) => void; copy: SkinInstance; close: () => void }) {
  const { state } = useGame()
  const [query, search] = useState('')
  const [target, choose] = useState<SkinInstance>()
  const eligible = state.inventory.filter(i => !i.isLocked && canCraft(i) && (i.appliedStickers?.length ?? 0) < 5)
  if (target) return <Inspector item={target} initialCopy={copy} onCrafted={onCrafted} editable compose close={close} changeSkin={()=>choose(undefined)}/>
  return <Dialog label="Choose a skin" close={close}>
    <div className="st-pad">
      <div className="flex items-center gap-3 pr-7"><AssetImage className="w-16" src={copy.image} alt=""/>
        <div><p>Preview sticker · {copy.finish}</p><h2>Choose a skin</h2></div></div>
      {!eligible.length ? <div className="my-4"><p>You need an unlocked skin with an empty sticker slot. Your sticker stays in Inventory.</p><Link className="st-secondary mt-2" to="/cases">Find a skin</Link></div> : <>
        <input className="st-search w-full my-3" type="search" aria-label="Filter available skins" value={query} placeholder="Find an unlocked skin" onChange={e=>search(e.target.value)}/>
        <div className="st-grid">{eligible.filter(i=>(i.weapon+' '+i.finish).toLowerCase().includes(query.toLowerCase())).map(i=>
          <button key={i.instanceId} className="st-tile" onClick={()=>choose(i)}>
            <span className="block h-24 w-full"><SkinArtwork item={i}/></span>
            <strong>{i.weapon} | {i.finish}</strong><small>{5-(i.appliedStickers?.length ?? 0)} free · Float {i.floatValue.toFixed(4)}</small>
          </button>)}</div>
      </>}
    </div>
  </Dialog>
}

export function InspectButton({ item, editable = false, thumbnail = false, onCrafted }: {
  onCrafted?: (skin: SkinInstance) => void
  item: SkinInstance; editable?: boolean; thumbnail?: boolean
}) {
  const [mode, setMode] = useState<'view'|'compose'>()
  const count = item.appliedStickers?.length ?? 0
  const close = () => setMode(undefined)
  if (item.stickerGrade && thumbnail) return <div className="h-16 w-20 shrink-0"><SkinArtwork item={item}/></div>
  return <>
    {!item.stickerGrade && <button className={thumbnail ? 'group block w-20 shrink-0 text-xs text-cs-muted hover:text-rarity-special' :
      'mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-rarity-special/40 bg-rarity-special/10 px-2 py-2.5 text-sm font-semibold text-rarity-special hover:bg-rarity-special/20'}
      title={'Inspect ' + item.weapon + ' | ' + item.finish + (count ? ' · ' + count + ' stickers · +$' + craftPremium(item).toFixed(2) : '')}
      onClick={() => setMode('view')} type="button">
      {thumbnail && <span className="block h-12 w-full"><SkinArtwork item={item}/></span>}
      <Box size={thumbnail ? 13 : 17} className="inline"/> {thumbnail ? '3D' : 'Inspect in 3D'}
    </button>}
    {editable && <button type="button" className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-rarity-special bg-rarity-special/10 text-sm font-semibold text-rarity-special hover:bg-rarity-special/20 disabled:opacity-50" disabled={item.isLocked || count >= 5 || (!!item.stickerGrade && item.isFavorited)} onClick={()=>setMode('compose')}>
      <Sticker size={16}/> {item.isLocked ? 'Unlock to customize' : count >= 5 ? 'All five slots filled' : item.stickerGrade ? item.isFavorited ? 'Unfavorite to apply' : 'Apply to a skin' : 'Try a sticker'}
    </button>}
    {mode && <Suspense fallback={<span role="status">Loading studio…</span>}>
      {item.stickerGrade ? <ChooseSkin copy={item} onCrafted={onCrafted} close={close}/> :
        <Inspector item={item} editable={editable} compose={mode==='compose'} close={close}/>}
    </Suspense>}
  </>
}
