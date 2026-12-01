import { getWearLabel } from '../utils/itemLabels'
import { WEAR_CONDITION_ORDER, WEAR_FLOAT_RANGES } from '../utils/wear'
import type { WearCondition } from '../data/models'

export function FloatScale({ value, wear }: { value: number; wear: WearCondition }) {
  return <figure className="mt-3 border border-cs-border bg-cs-panel p-3" aria-label={`Float scale. Your float ${value.toFixed(4)}, ${getWearLabel(wear)}`}>
    <figcaption className="text-sm font-semibold text-cs-text">Your float: {value.toFixed(4)} · Condition: {getWearLabel(wear)}</figcaption>
    <p className="mt-1 text-sm leading-5 text-cs-muted">Float measures how worn a skin is. Lower numbers usually mean less visible wear.</p>
    <div className="relative mt-5 flex h-4 overflow-hidden rounded-sm" aria-hidden="true">{WEAR_CONDITION_ORDER.map((condition, index) => <div className={['bg-cs-green', 'bg-rarity-industrial', 'bg-rarity-restricted', 'bg-cs-amber', 'bg-rarity-covert'][index]} key={condition} style={{ width: `${(WEAR_FLOAT_RANGES[condition].max - WEAR_FLOAT_RANGES[condition].min) * 100}%` }} />)}<span className="absolute -top-1 h-6 w-0.5 bg-cs-text shadow-[0_0_0_2px_black]" style={{ left: `${Math.min(100, Math.max(0, value * 100))}%` }} /></div>
    <div className="mt-1 flex justify-between text-xs text-cs-muted"><span>0.00 · cleaner</span><span>1.00 · more worn</span></div>
    <ol className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-cs-muted sm:grid-cols-5">{WEAR_CONDITION_ORDER.map((condition) => <li className={condition === wear ? 'font-semibold text-cs-text' : ''} key={condition}>{getWearLabel(condition)}<span className="block">{WEAR_FLOAT_RANGES[condition].min.toFixed(2)}–{WEAR_FLOAT_RANGES[condition].max.toFixed(2)}</span></li>)}</ol>
    <details className="mt-3 text-xs leading-5 text-cs-muted"><summary className="cursor-pointer text-cs-text">How It Works</summary><p className="mt-1">Not every skin can have every float value. Some skins are only available within a smaller range. Float is not a percentage of damage, and skins do not become more worn over time in this simulator.</p></details>
  </figure>
}
