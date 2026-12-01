import { useState } from 'react'
import { AssetImage } from './AssetImage'
import { Rarity } from '../data/models'
import { SKIN_DEFINITIONS } from '../data/skins'

const blueArt = SKIN_DEFINITIONS.filter((skin) => skin.rarity === Rarity.MilSpec && skin.image && !skin.image.includes('placeholder')).slice(0, 10)
const purpleArt = SKIN_DEFINITIONS.filter((skin) => skin.rarity === Rarity.Restricted && skin.image && !skin.image.includes('placeholder')).slice(0, 2)

const lessons = [
  { title: 'Choose Your Skins', body: 'Select skins from the left side to add them to your Trade-Up.' },
  { title: 'Fill the Contract', body: 'A regular Trade-Up needs 10 compatible skins. Once you select your first skin, the game shows which other skins can be used with it.' },
  { title: 'Check the Possible Results', body: 'These are the skins you could receive. Each result has a chance of appearing.' },
  { title: 'Check the Risk', body: 'Your selected skins have a combined value. Compare that with the possible results before deciding whether the Trade-Up is worth trying.' },
  { title: 'Complete the Trade-Up', body: 'In a real Trade-Up, all 10 selected skins would be removed and replaced with one new skin.' },
  { title: 'Your Result', body: 'You received a higher-rarity skin. A higher rarity does not always mean a higher price.' },
] as const

export function TradeUpPractice({ onClose }: { onClose: () => void }) {
  const [selected, setSelected] = useState<number[]>([])
  const [stage, setStage] = useState(0)
  const [result, setResult] = useState<'gain' | 'loss'>('gain')
  const finished = stage === 5
  function choose(index: number) {
    setSelected((current) => current.includes(index) ? current.filter((value) => value !== index) : [...current, index])
    if (stage === 0) setStage(1)
  }
  function next() {
    if (stage === 1 && selected.length !== 10) return
    setStage((current) => Math.min(current + 1, 5))
  }
  function restart() { setSelected([]); setStage(0) }
  return <section aria-label="Trade-Up Practice Mode" className="mt-4 border-2 border-rarity-industrial bg-cs-panel p-3 sm:p-5" data-testid="trade-up-practice">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-bold text-rarity-industrial">Practice Mode — Nothing you do here affects your real inventory or money.</p><h2 className="mt-2 text-xl font-semibold text-cs-text">{lessons[stage].title}</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-cs-muted">{lessons[stage].body}</p></div><button className="min-h-10 border border-cs-border px-3 text-sm text-cs-text" onClick={onClose} type="button">Close Practice</button></div>
    <p className="mt-3 text-xs text-cs-muted">Illustrative example values, not market predictions: 10 blue skins at $1 each → one purple skin worth either $18 or $4.</p>
    <div className="mt-4 grid gap-4 md:grid-cols-2"><div><h3 className="font-semibold text-cs-text">Demo skins · {selected.length}/10 selected</h3><div className="mt-2 grid grid-cols-3 gap-2 min-[400px]:grid-cols-5">{Array.from({ length: 10 }, (_, index) => <button aria-pressed={selected.includes(index)} className={`min-h-16 border p-1 text-center text-xs ${selected.includes(index) ? 'border-rarity-industrial bg-rarity-industrial/20 text-cs-text' : 'border-cs-border text-cs-muted'}`} key={index} onClick={() => choose(index)} type="button">{blueArt[index % blueArt.length] ? <AssetImage alt="" className="mx-auto h-10 w-full object-contain" src={blueArt[index % blueArt.length].image} /> : null}Blue skin {index + 1}<span className="block">$1</span></button>)}</div></div><div><h3 className="font-semibold text-cs-text">{finished ? 'Practice result' : 'Possible results'}</h3><div className="mt-2 grid grid-cols-2 gap-2 text-sm"><div className="border border-rarity-restricted p-3">{purpleArt[0] ? <AssetImage alt="" className="h-16 w-full object-contain" src={purpleArt[0].image} /> : null}<strong className="text-cs-text">Purple skin A · $18</strong><p className="mt-1 text-cs-muted">50% example chance · +$8</p></div><div className="border border-rarity-restricted p-3">{purpleArt[1] ? <AssetImage alt="" className="h-16 w-full object-contain" src={purpleArt[1].image} /> : null}<strong className="text-cs-text">Purple skin B · $4</strong><p className="mt-1 text-cs-muted">50% example chance · −$6</p></div></div><p className="mt-2 text-sm text-cs-muted">Input Value: $10 · Estimated Return: $11 · Estimated Profit or Loss: +$1</p>{finished ? <p className="mt-2 font-semibold text-rarity-industrial" role="status">Demo result: Purple skin {result === 'gain' ? 'A ($18, +$8)' : 'B ($4, −$6)'}. Your real items and balances are untouched.</p> : null}</div></div>
    <div className="mt-4 flex flex-wrap gap-2"><button className="min-h-10 border border-cs-border px-3 text-sm text-cs-text" disabled={stage === 0} onClick={() => setStage((current) => current - 1)} type="button">Back</button>{finished ? <><button className="min-h-10 border border-rarity-industrial px-3 text-sm text-rarity-industrial" onClick={restart} type="button">Try Again</button><button className="min-h-10 border border-cs-border px-3 text-sm text-cs-text" onClick={onClose} type="button">Build a Real Trade-Up</button></> : stage === 4 ? <button className="min-h-10 border border-rarity-industrial px-3 text-sm font-semibold text-rarity-industrial" onClick={() => { setResult(Math.random() < 0.5 ? 'gain' : 'loss'); next() }} type="button">Run Practice Trade-Up</button> : <button className="min-h-10 border border-rarity-industrial px-3 text-sm font-semibold text-rarity-industrial disabled:opacity-40" disabled={stage === 1 && selected.length !== 10} onClick={next} type="button">Continue</button>}</div>
  </section>
}
