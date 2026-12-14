import { Gem } from 'lucide-react'
import type { SkinInstance } from '../data/models'
import { collectible } from '../utils/quality'

export function Quality({item, breakdown=false}:{item:SkinInstance;breakdown?:boolean}) {
  const q = collectible(item)
  const caption = 'Collectible quality ' + q.score + '/100 · independent of sale price'
  const badge = <span className={'gem-rank ' + (q.score >= 75 ? 'gold' : q.score >= 55 ? 'iris' : '')} title={caption} aria-label={caption}><Gem size={13}/>{q.score}</span>
  return breakdown ? <details className="text-sm my-2"><summary className="cursor-pointer">{badge} Collectible quality · out of 100</summary>
    <p className="text-cs-muted my-2">Condition +{q.condition} · Rarity +{q.rarity} · Pattern +{q.pattern} · Edition +{q.edition} · Value +{q.value}</p>
    <p>Closer to this finish’s minimum float earns extra points (range {q.lo}–{q.hi}). The score caps at 100 and never sets the price.</p></details> : badge
}
