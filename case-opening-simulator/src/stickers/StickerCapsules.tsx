import { AssetImage } from '../components/AssetImage'
import { useMinuteNow } from '../hooks/useMinuteNow'
import { useMemo, useState, type CSSProperties } from 'react'
import { BadgeCheck, LockKeyhole, Search } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { CaseOpenControls } from '../components/CaseOpenControls'
import { careerLicensePrice, getCareerMultiOpenBatch } from '../career/careerUpgrades'
import { useGame } from '../hooks/useGame'
import { isFeatureUnlocked } from '../progression/featureUnlocks'
import { applyDailyCaseDiscountToCase } from '../rewards/dailyRewards'
import { getInventoryFreeSlots } from '../utils/inventoryCapacity'
import { formatCurrency as cash } from '../utils/format'
import { capsules, hasStickerArt, type StickerCapsule } from './catalog'
import { stickerColor, capsuleTiers, stickerGrades, stickerColors, licenseCost, openingCost } from './economy'
import { capsuleCases } from './items'
import { Dialog } from './Dialog'

const byCost = [...capsules].sort((a,b) => openingCost(a) - openingCost(b))

function CapsuleDetail({ capsule, close }: { capsule: StickerCapsule; close: () => void }) {
  const { state, purchaseCaseLicense, openCase } = useGame()
  const now = useMinuteNow()
  const owned = state.casesUnlocked.includes(capsule.id)
  const definition = applyDailyCaseDiscountToCase(capsuleCases.get(capsule.id)!, state.dailyRewards, now)
  const license = careerLicensePrice(licenseCost(capsule),state.careerUpgrades)
  const free = getInventoryFreeSlots(state)
  const [confirm, setConfirm] = useState(false)
  const canTrade = isFeatureUnlocked(state, 'cswear')
  const [params] = useSearchParams()
  const [selected, select] = useState('')
  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const i of state.inventory) if (i.stickerGrade) map.set(i.id, (map.get(i.id) ?? 0) + 1)
    return map
  }, [state.inventory])
  return <Dialog label="Capsule contents" close={close}>
    <div className="st-pad">
      <div className="flex items-center gap-3 pr-7 mb-3">
        <AssetImage className="w-16" alt="" src={capsule.image}/>
        <div><h2>{capsule.name}</h2><p>{cash(definition.cost)} per opening · {free} free inventory slots</p></div>
      </div>
      {capsule.stickers.some(s => !hasStickerArt(s.id)) &&
        <p className="mb-3 text-sm">Numbered badges stand in for unavailable artwork. Names, odds and values are unchanged.</p>}
      {params.get('guide') === '1' && <p role="status" className="mb-3 rounded border border-rarity-special p-3 text-sm text-rarity-special">{selected ? 'The percentage below that design is its chance per opening. Close this preview to continue the guide.' : 'Select any design below to see its exact chance. You can explore for free without buying a license.'}</p>}
      {owned ? <>
        <CaseOpenControls unit="capsules" canOpen={free > 0} caseDef={definition} maxQuantity={getCareerMultiOpenBatch(state.careerUpgrades)}
          money={state.money} openingCredits={state.dailyRewards.openingCredits} onOpen={(quantity, options) => {
            close()
            openCase(capsule.id, quantity, options)
          }}/>
        {!free && <Link className="text-rarity-special" to="/inventory">Inventory full · Make room</Link>}
      </> : <div className="rounded-xl border border-cs-border bg-cs-surface p-3">
        <p>Buy the license once this run. Each opening gives one random sticker to keep, apply or trade from Inventory.</p>
        <div className="flex gap-2 flex-wrap mt-2 items-center">
          <button className="st-primary" disabled={state.money < license} onClick={() => confirm ? purchaseCaseLicense(capsule.id) : setConfirm(true)}>
            {confirm ? 'Confirm license' : 'Buy license'} · {cash(license)}
          </button>
          {confirm && <button className="st-secondary" onClick={()=>setConfirm(false)}>Cancel</button>}
          {state.money < license ? <Link className="text-rarity-special" to="/work">Earn {cash(license-state.money)} in Work</Link> :
            <p>{cash(state.money-license)} left after purchase</p>}
        </div>
      </div>}
      <div className="st-odds">{capsuleTiers(capsule).map(t => <span key={t.rank} style={{ color: stickerColors[t.rank] }}>{stickerGrades[t.rank]} · {(t.chance*100).toFixed(2)}%</span>)}</div>
      <p className="mb-3">Select a design to check its odds or find a specific copy.</p>
      <div className="st-grid">{capsule.stickers.map(s => {
        const tier = capsuleTiers(capsule).find(t => t.entries.includes(s))!
        return <div key={s.id} className="grid gap-1">
          <button type="button" className="st-tile" aria-pressed={selected === s.id} onClick={() => select(selected === s.id ? '' : s.id)}
            style={{ '--ink': stickerColor(s) } as CSSProperties}>
            {counts.has(s.id) && <span className="st-owned">×{counts.get(s.id)}</span>}
            <AssetImage alt="" src={s.image} loading="lazy"/><strong>{s.name}</strong>
            <span className="st-between"><small>{s.rarity}</small><b>{cash(state.marketValues[s.id] ?? s.price)}</b></span>
          </button>
          {selected === s.id && <div className="text-xs text-center">
            <p>{(100*tier.chance/tier.entries.length).toFixed(3)}% per opening</p>
            {canTrade ? <Link className="st-secondary" to={'/cswear?skin='+s.id}>View offers</Link> : <p>Trade at Career level 3</p>}
          </div>}
        </div>
      })}</div>
    </div>
  </Dialog>
}

export default function StickerCapsules() {
  const { state } = useGame()
  const now = useMinuteNow()
  const licenses = state.casesUnlocked
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [params] = useSearchParams()
  const [capsule, setCapsule] = useState<StickerCapsule | undefined>(()=>capsules.find(c=>c.id===params.get('capsule')))
  const q = query.trim().toLowerCase()
  const sets = byCost.filter(c => (!filter || licenses.includes(c.id) === (filter === 'Licensed')) &&
    (!q || c.name.toLowerCase().includes(q) || c.stickers.some(s => s.name.toLowerCase().includes(q))))
  return <section className="st-page">
    <div className="st-between st-heading">
      <div><h2>Sticker Capsules</h2><Link className="text-rarity-special underline" to="/album?stickers">Sticker album</Link><p>{capsules.filter(c=>licenses.includes(c.id)).length} of {capsules.length} licensed · {state.stickerBook.opened} opened</p>
        <p>Open a capsule, then select a sticker or a skin in Inventory to try a design for free.</p></div>
      <Link to="/inventory" className="st-secondary">Inventory</Link>
    </div>
    <div className="st-toolbar">
      <label><Search size={16}/><input aria-label="Search sticker catalog" placeholder="Find a capsule or sticker" value={query} onChange={e => setQuery(e.target.value)}/></label>
      <select aria-label="Filter catalog" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">All licenses</option><option>Licensed</option><option>Locked</option>
      </select>
    </div>
    <div className="st-grid st-cap-grid">{sets.map(c => {
      const owned = licenses.includes(c.id)
      return <button className="st-tile" key={c.id} onClick={() => setCapsule(c)}>
        <span className={'st-license ' + (owned ? 'is-owned' : '')}>{owned ? <BadgeCheck size={14}/> : <LockKeyhole size={13}/>}{owned ? 'Licensed' : cash(careerLicensePrice(licenseCost(c),state.careerUpgrades))}</span>
        <AssetImage src={c.image} alt="" decoding="async" loading="lazy"/>
        <strong>{c.name}</strong><span className="st-between"><small>{c.stickers.length} stickers</small><b>{cash(applyDailyCaseDiscountToCase(capsuleCases.get(c.id)!, state.dailyRewards, now).cost)} / <span>opening</span></b></span>
      </button>
    })}</div>
    {!sets.length && <div className="st-empty">No matches. Try a broader search.</div>}
    {capsule && <CapsuleDetail capsule={capsule} close={() => setCapsule(undefined)}/>}
  </section>
}
