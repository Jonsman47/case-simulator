import { priceHistoryForSkin } from '../market/marketSimulation'
import { collectible } from '../utils/quality'
import { Quality } from '../components/Quality'
import { AlertTriangle, Eye, Share2, Trophy, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppliedStickerStrip, SkinArtwork } from '../components/SkinArtwork'
import { stickerSearchText } from '../utils/stickerArt'
import { craftPremium } from '../stickers/economy'
import { ItemEditionBadge } from '../components/ItemEditionBadge'
import { ItemDetailModal } from '../components/ItemDetailModal'
import { PatternBadge } from '../components/PatternInfo'
import { type SkinInstance } from '../data/models'
import { getSkinRarityColor } from '../data/rarities'
import { useGame } from '../hooks/useGame'
import { formatCurrency } from '../utils/format'
import { getCurrentItemMarketValue } from '../utils/inventory'
import { sortInventory } from '../utils/inventoryFilters'
import { getSkinRarityLabel, getWearLabel } from '../utils/itemLabels'
import {
  createTrophySlotDefinitions,
  getMissingTrophyAssignments,
  getTrophyCombinedValue,
  getTrophyDisplayItem,
  getTrophyInventoryItem,
  getTrophyRoomSlotCount,
  getTrophyScoreForInventory,
  type TrophySlotDefinition,
} from '../utils/trophyRoom'
function SummaryPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-cs-border bg-cs-panel px-3 py-2">
      <p className="font-mono text-[10px] uppercase text-cs-muted">{label}</p>
      <p className="mt-1 text-sm font-semibold text-cs-text">{value}</p>
    </div>
  )
}

function getItemSearchText(item: SkinInstance) {
  return `${item.weapon} ${item.finish} ${getSkinRarityLabel(item)} ${getWearLabel(item.wear)} ${item.pattern?.name ?? ''} ${item.paintSeed ?? ''} ${stickerSearchText(item)}`.toLowerCase()
}

function TrophySlotCard({
  displayItem,
  inventoryItem,
  isMissing,
  marketValues,
  onOpenDetails,
  onRemove,
  onSelect,
  slot,
  presenting, featured, onFeature,
}: {

  presenting:boolean
  featured:boolean
  onFeature:()=>void
  displayItem: SkinInstance | undefined
  inventoryItem: SkinInstance | undefined
  isMissing: boolean
  marketValues: Record<string, number>
  onOpenDetails: (item: SkinInstance) => void
  onRemove: (slotId: string) => void
  onSelect: (slotId: string) => void
  slot: TrophySlotDefinition
}) {
  const rarityColor = displayItem ? getSkinRarityColor(displayItem) : undefined
  const value = displayItem ? getCurrentItemMarketValue(inventoryItem ?? displayItem, marketValues) : 0
  const premium = displayItem ? craftPremium(displayItem) : 0
  return <article className={'plinth '+(featured?'featured ':'')+(displayItem?'occupied':'vacant')}>
    <header className="flex items-center justify-between gap-2 text-xs">
      <span>{featured?'◆ Centerpiece':slot.title}</span>
      {displayItem && <Quality item={displayItem}/>}
    </header>
    {displayItem ? <>
      <button className="exhibit" onClick={()=>onOpenDetails(inventoryItem??displayItem)}>
        <SkinArtwork alt={displayItem.weapon+' '+displayItem.finish} item={displayItem} />
      </button>
      {Boolean(displayItem.appliedStickers?.length) && <div className="exhibit-craft">
        <AppliedStickerStrip item={displayItem} />
        {premium > 0 && <span title="Included in this skin’s estimated value">+{formatCurrency(premium)} craft</span>}
      </div>}
      <h3 style={{color:rarityColor}}>{displayItem.weapon} | {displayItem.finish}</h3>
      <p className="text-xs text-cs-muted">{displayItem.stickerGrade ? displayItem.stickerGrade + " · Unapplied" : getWearLabel(displayItem.wear) + " · " + displayItem.floatValue.toFixed(6)} · {formatCurrency(value)}</p>
      <div className="mt-1 flex flex-wrap items-center justify-center gap-1">
        <ItemEditionBadge compact item={displayItem} />
        <PatternBadge compact item={displayItem} />
      </div>
      {isMissing && <p className="text-amber-300">Missing from inventory.</p>}
      {!presenting && <footer>
        <button onClick={onFeature}>{featured?'Unpin':'Feature'}</button>
        <button onClick={()=>onOpenDetails(inventoryItem??displayItem)}><Eye size={14}/> View</button>
        <button onClick={()=>onSelect(slot.id)}>Replace</button>
        <button onClick={()=>onRemove(slot.id)}><X size={14}/> Remove</button>
      </footer>}
    </> : isMissing?<><p>Missing from inventory.</p><footer><button onClick={()=>onRemove(slot.id)}>Remove</button><button onClick={()=>onSelect(slot.id)}>Replace</button></footer></>:<button className="choose-exhibit" onClick={()=>onSelect(slot.id)}><Trophy size={23}/>Choose Skin</button>}
  </article>
}

export function TrophyRoomView() {
  const {
    assignTrophyItem,
    cloud,
    removeTrophyItem,
    sellItem,
    state,
    toggleItemFavorite,
    toggleItemLock,
  } = useGame()
  const slotDefinitions = useMemo(
    () => createTrophySlotDefinitions(getTrophyRoomSlotCount(state.learnedSkillNodeIds, state.careerUpgrades)),
    [state.careerUpgrades, state.learnedSkillNodeIds],
  )
  const [selectedSlotId, setSelectedSlotId] = useState(slotDefinitions[0]?.id ?? 'showcase_1')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [candidateId, setCandidateId] = useState('')
  const [displayNotice, setDisplayNotice] = useState(false)
  const [activeItemId, setActiveItemId] = useState<string>()
  const activeItem = state.inventory.find(item => item.instanceId === activeItemId)
  function setActiveItem(item?: SkinInstance) {
    setActiveItemId(item?.instanceId)
  }
  const [search, setSearch] = useState('')
  const [presenting,setPresenting]=useState(false)
  const [rank,setRank]=useState('quality')
  const [prefs,setPrefs]=useState(()=>{
    const defaults={theme:'amber',feature:'',order:'slot',title:''}
    try {return {...defaults,...JSON.parse(localStorage.getItem('trophy-decor')??'{}')} as typeof defaults} catch {return defaults}
  })
  function decorate(changes:Partial<typeof prefs>){
    const next={...prefs,...changes}
    setPrefs(next)
    try { localStorage.setItem('trophy-decor',JSON.stringify(next)) } catch { /* Session only */ }
  }
  const missingAssignments = useMemo(
    () => getMissingTrophyAssignments(state.trophyAssignments, state.inventory),
    [state.inventory, state.trophyAssignments],
  )
  const trophyScore = getTrophyScoreForInventory(state.trophyAssignments, state.inventory, state.marketValues)
  const combinedValue = getTrophyCombinedValue(state.trophyAssignments, state.inventory, state.marketValues)
  const filledCount = slotDefinitions.filter((slot) => state.trophyAssignments[slot.id]).length
  function postcard() {
    // An opt-in local keepsake containing only the displayed designs.
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 190 + displayed.length * 86
    const c = canvas.getContext('2d')
    if (!c) return
    c.fillStyle='#101926'
    c.fillRect(0,0,canvas.width,canvas.height)
    c.fillStyle='#e6bd70'
    c.font='bold 46px system-ui'
    c.fillText(prefs.title || 'Private collection', 56,80,1080)
    displayed.forEach((item,i)=>{
      c.fillStyle='#1d3043'
      c.fillRect(56,128+i*86,1088,76)
      c.fillStyle='#e6bd70'
      c.font='22px monospace'
      c.fillText(String(i+1).padStart(2,'0'),82,174+i*86)
      c.fillStyle='#eff4ff'
      c.font='bold 26px system-ui'
      c.fillText(item.weapon+'  /  '+item.finish,151,175+i*86,700)
      c.fillStyle='#95cecb'
      c.font='20px system-ui'
      c.fillText(item.stickerGrade??getWearLabel(item.wear),885,173+i*86,240)
    })
    const link=document.createElement('a')
    link.download='collection.png'
    link.href=canvas.toDataURL()
    link.click()
  }
  const displayed=state.inventory.filter(item=>Object.values(state.trophyAssignments).some(a=>a?.itemId===item.instanceId))
  const honors=[
    {label:'Curator',goal:5,count:new Set(displayed.map(item=>item.id)).size,hint:'different finishes'},
    {label:'Prismatic',goal:4,count:new Set(displayed.map(item=>item.rarity)).size,hint:'rarity tiers'},
    {label:'Mint',goal:3,count:displayed.filter(item=>collectible(item).score>=60).length,hint:'skins rated 60+'},
    {label:'Artisan',goal:3,count:displayed.filter(item=>item.appliedStickers?.length).length,hint:'stickered skins'},
  ]
  const filteredInventory = useMemo(() => {
    const searchText = search.trim().toLowerCase()
    const sortedItems = sortInventory(
      state.inventory,
      rank === 'quality' ? 'qualityDesc' : rank === 'float' ? 'wearBest' : 'valueDesc',
      state.marketValues,
    )

    return searchText ? sortedItems.filter((item) => getItemSearchText(item).includes(searchText)) : sortedItems
  }, [search, state.inventory, state.marketValues, rank])
  const exhibits=slotDefinitions.filter(s=>!presenting||getTrophyInventoryItem(state.trophyAssignments,state.inventory,s.id)).sort((a,b)=>{
    const l=getTrophyDisplayItem(state.trophyAssignments,state.inventory,a.id)
    const r=getTrophyDisplayItem(state.trophyAssignments,state.inventory,b.id)
    const pin=Number(r?.instanceId===prefs.feature)-Number(l?.instanceId===prefs.feature)
    if(pin || prefs.order==='slot') return pin
    if(!l || !r) return Number(!!r)-Number(!!l)
    return prefs.order==='value'
      ? getCurrentItemMarketValue(r, state.marketValues) - getCurrentItemMarketValue(l, state.marketValues)
      : collectible(r).score - collectible(l).score
  })
  function openPicker(slotId: string) {
    setSelectedSlotId(slotId)
    setCandidateId(''); setSearch('')
    setPickerOpen(true)
  }
  function displayCandidate() {
    if (!state.inventory.some((item) => item.instanceId === candidateId)) return
    assignTrophyItem(selectedSlotId, candidateId)
    setPickerOpen(false)
    setDisplayNotice(true)
  }

  return (<section className={'gallery '+prefs.theme+(presenting && filledCount?' presenting':'')}>
    <div className="gallery-head">
      <div><p className="uppercase tracking-widest text-xs">Trophy Room</p><h1>{prefs.title||'Private collection'}</h1><Link className="text-sm text-rarity-special" to="/album">Craft memories →</Link></div>
      <div className="flex gap-2 flex-wrap">            <SummaryPill label="Room Score" value={String(trophyScore)} />
            <SummaryPill label="Combined Value" value={formatCurrency(combinedValue)} />
            <SummaryPill label="Filled Slots" value={`${filledCount}/${slotDefinitions.length}`} /></div>
      <button className="chip-btn" disabled={!displayed.length} onClick={postcard}>Save postcard</button>
      <button className="chip-btn" disabled={!displayed.length} onClick={()=>setPresenting(!presenting)}>{presenting?'Edit room':'Showcase'}</button>
    </div>
    {!presenting && <div className="decor">
      <input maxLength={36} placeholder="Name your gallery" aria-label="Gallery title" value={prefs.title} onChange={e=>decorate({title:e.target.value})}/>
      <select aria-label="Gallery lighting" value={prefs.theme} onChange={e=>decorate({theme:e.target.value})}><option value="amber">Amber velvet</option><option value="polar">Polar glass</option><option value="orchid">Orchid dusk</option></select>
      <select aria-label="Arrange exhibits" value={prefs.order} onChange={e=>decorate({order:e.target.value})}><option value="slot">Slot order</option><option value="quality">Best quality</option><option value="value">Highest value</option></select>
      <Link className="ml-auto flex gap-2 items-center" to={cloud.profile?'/profile':'/settings'}><Share2 size={15}/>{cloud.profile?.isTrophyShowcasePublic?'Public profile':'Private · Set Up Sharing'}</Link>
    </div>}
      {missingAssignments.length > 0 ? (
        <div className="mt-5 flex items-start gap-2 border border-rarity-covert bg-rarity-covert/10 p-3 text-sm text-rarity-covert">
          <AlertTriangle className="mt-0.5 shrink-0" size={17} />
          <p>{missingAssignments.length} showcased item{missingAssignments.length === 1 ? '' : 's'} no longer in inventory.</p>
        </div>
      ) : null}
      {displayNotice && !presenting ? <p className="mt-4 border border-cs-green bg-cs-green/10 p-3 text-sm text-cs-text" role="status"><strong>Skin Added to Trophy Room</strong><span className="block text-cs-muted">You can change your display whenever you want.</span></p> : null}
    <div className="flex flex-wrap gap-2 my-3">
      {honors.filter(h=>!presenting||h.count>=h.goal).map(h=><span className={'honor '+(h.count>=h.goal?'earned':'')} key={h.label}>
        <Trophy size={14}/> {h.label} · {Math.min(h.goal,h.count)}/{h.goal} {h.hint}
      </span>)}
    </div>
    <div className="gallery-grid">
      {exhibits.map((slot)=>{
            const assignment = state.trophyAssignments[slot.id]
            const inventoryItem = getTrophyInventoryItem(state.trophyAssignments, state.inventory, slot.id)
            const displayItem = getTrophyDisplayItem(state.trophyAssignments, state.inventory, slot.id)
            const isMissing = Boolean(assignment && !inventoryItem)

            return (
              <TrophySlotCard
          presenting={presenting}
          featured={!!displayItem && prefs.feature===displayItem.instanceId}
          onFeature={()=>decorate({feature:prefs.feature===displayItem?.instanceId?'':displayItem?.instanceId??''})}
                displayItem={displayItem}
                inventoryItem={inventoryItem}
                isMissing={isMissing}
                key={slot.id}
                marketValues={state.marketValues}
                onOpenDetails={setActiveItem}
                onRemove={removeTrophyItem}
                onSelect={openPicker}
                slot={slot}
              />
            )
          })}
        </div>
      <ItemDetailModal
        isOwned={activeItem ? state.inventory.some((item) => item.instanceId === activeItem.instanceId) : false}
        item={activeItem}
        items={state.inventory}
        marketHistory={priceHistoryForSkin(activeItem?.id, state)}
        onClose={() => setActiveItem(undefined)}
        onItemChange={setActiveItem}
        onSell={sellItem}
        onToggleFavorite={toggleItemFavorite}
        onToggleLock={toggleItemLock}
        marketValues={state.marketValues}
      />
      {pickerOpen ? <div aria-modal="true" className="fixed inset-0 z-[90] grid place-items-center bg-black/75 p-3" role="dialog" aria-label="Choose a Skin to Display" onKeyDown={(event) => { if (event.key === 'Escape') setPickerOpen(false) }}><section className="max-h-[95dvh] overflow-auto w-full max-w-xl border border-cs-border bg-cs-surface p-4 shadow-2xl"><h2 className="text-xl font-semibold text-cs-text">Choose a Skin to Display</h2><div className="decor"><input aria-label="Search skin, sticker or seed" placeholder="Search skin, sticker or seed" value={search} onChange={e=>{setSearch(e.target.value);setCandidateId('')}}/><select aria-label="Sort candidates" value={rank} onChange={e=>setRank(e.target.value)}><option value="quality">Quality</option><option value="float">Float</option><option value="value">Value</option></select></div>
      {candidateId && Object.values(state.trophyAssignments).some(a=>a?.itemId===candidateId) && <p className="text-amber-300 text-sm">Already displayed. This moves the original here.</p>}
      {!filteredInventory.length && search && <p>No matching skins</p>}
      {state.inventory.length ? (
        <div className="mt-4 max-h-[min(55dvh,30rem)] space-y-2 overflow-y-auto">
          {filteredInventory.map(item => (
            <button
              aria-pressed={candidateId === item.instanceId}
              className={`flex min-h-14 w-full items-center gap-3 border p-2 text-left ${candidateId === item.instanceId ? 'border-white outline outline-2 outline-cyan-400' : 'border-cs-border'}`}
              key={item.instanceId}
              onClick={() => setCandidateId(item.instanceId)}
              type="button"
            >
              <span className="h-12 w-16 shrink-0"><SkinArtwork item={item}/></span>
              <span className="min-w-0 text-sm text-cs-text">
                {item.weapon} | {item.finish}
                <span className="block text-xs text-cs-muted">{item.stickerGrade ? item.stickerGrade + " · Unapplied" : getWearLabel(item.wear) + " · " + item.floatValue.toFixed(6)} <span className="sr-only">{item.instanceId}</span></span>
                <AppliedStickerStrip item={item}/>
              </span>
              <span className="ml-auto"><Quality item={item}/></span>
            </button>
          ))}
        </div>
      ) : <div className="mt-4 border border-cs-border p-4 text-sm"><h3 className="font-semibold text-cs-text">No Skins Available</h3><p className="mt-1 text-cs-muted">Open cases or buy skins to build your collection. Your eligible skins will appear here.</p></div>}
      <div className="mt-4 flex justify-end gap-2">
        <button autoFocus className="min-h-10 border border-cs-border px-4 text-cs-text" onClick={() => setPickerOpen(false)} type="button">Cancel</button>
        <button className="min-h-10 border border-rarity-special px-4 text-rarity-special disabled:opacity-40" disabled={!candidateId} onClick={displayCandidate} type="button">Display Skin</button>
      </div></section></div> : null}
    </section>
  )
}
