import { getWearLabel } from '../utils/itemLabels'
import { WEAR_CONDITION_ORDER, WEAR_FLOAT_RANGES } from '../utils/wear'
import type { WearCondition } from '../data/models'

export function FloatScale({ value, wear }: { value: number; wear: WearCondition }) {
  return <figure className="min-w-0 border border-cs-border bg-cs-panel p-3" data-onboarding-target="inspection-float" aria-label={`Float scale. ${getWearLabel(wear)}, ${value.toFixed(4)}`}>
    <figcaption className="flex flex-wrap gap-x-4 text-sm text-cs-text"><span>Condition: <strong>{getWearLabel(wear)}</strong></span><span>Float: <strong>{value.toFixed(4)}</strong></span></figcaption>
    <div className="relative mt-3 flex h-4 rounded-sm" aria-hidden="true">{WEAR_CONDITION_ORDER.map((condition, index) => <div className={`${['bg-cs-green', 'bg-rarity-industrial', 'bg-rarity-restricted', 'bg-cs-amber', 'bg-rarity-covert'][index]} ${condition === wear ? 'ring-2 ring-white ring-inset' : ''}`} key={condition} style={{ width: `${(WEAR_FLOAT_RANGES[condition].max - WEAR_FLOAT_RANGES[condition].min) * 100}%` }} />)}<span className="absolute -top-1.5 h-7 w-1 bg-white shadow-[0_0_0_2px_black]" style={{ left: `${Math.min(100, Math.max(0, value * 100))}%` }} /></div>
    <ol className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-cs-muted">{WEAR_CONDITION_ORDER.map((condition) => <li className={condition === wear ? 'font-bold text-cs-text' : ''} key={condition}>{getWearLabel(condition)} <span className="font-mono">{WEAR_FLOAT_RANGES[condition].min.toFixed(2)}–{WEAR_FLOAT_RANGES[condition].max.toFixed(2)}</span></li>)}</ol>
    <p className="mt-2 text-xs text-cs-muted">Lower float usually means a cleaner-looking skin.</p>
    <details className="mt-1 text-xs text-cs-muted"><summary className="cursor-pointer text-cs-text">How float works</summary><p className="mt-1">Float is a number that describes a skin's wear. The number determines its condition, from Factory New to Battle-Scarred. For example, 0.03 is Factory New, while 0.25 is Field-Tested. Skins do not become more worn over time. Some skins can only have certain float values.</p></details>
  </figure>
}
