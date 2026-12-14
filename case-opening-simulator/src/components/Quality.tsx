import { Gem } from 'lucide-react'
import type { SkinInstance } from '../data/models'
import { collectible } from '../utils/quality'

export function Quality({item, breakdown=false, rating}:{item:SkinInstance;breakdown?:boolean;rating?:ReturnType<typeof collectible>}) {
  const q = rating ?? collectible(item)
  const caption = `Collectible quality ${q.score}/100${q.craft ? ' · Stickers +' + q.craft : ''}`
  const badge = <span className={'gem-rank ' + (q.score >= 75 ? 'gold' : q.score >= 55 ? 'iris' : '')} title={caption} aria-label={caption}><Gem size={13}/>{q.score}</span>
  if (!breakdown) return badge

  const scores = { Condition: q.condition, Rarity: q.rarity, Pattern: q.pattern, Edition: q.edition, Value: q.value, Stickers: q.craft }
  return (
    <details className="text-sm my-2">
      <summary className="cursor-pointer">{badge} Collectible quality · out of 100</summary>
      <dl className="my-2 grid grid-cols-2 gap-1">
        {Object.entries(scores).map(([label, points]) => (
          <div className="flex items-center justify-between bg-cs-panel px-2 py-1 text-xs" key={label}>
            <dt className="text-cs-muted">{label}</dt>
            <dd className={points ? 'font-semibold text-cs-text' : 'text-cs-muted'}>+{points}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-cs-muted">
        Floats near this finish’s minimum earn extra points (range {q.lo}–{q.hi}). Applied stickers earn up to 14 points for their count and craft value. The score caps at 100 and never sets the price.
      </p>
    </details>
  )
}
