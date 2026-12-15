import { useRef, useState, type CSSProperties } from 'react'
import { ArrowRight, Check, X } from 'lucide-react'
import { useGame } from '../hooks/useGame'
import { getSkinRarityColor } from '../data/rarities'
import { getSkinRarityLabel } from '../utils/itemLabels'
import { formatCurrency } from '../utils/format'
import { dealPair, difficulty } from '../utils/priceQuiz'
import { playCue } from '../utils/collectibleSound'
import { AssetImage } from './AssetImage'
import './priceQuiz.css'

// Avoid repeating any of the last ten answered pairs.
const recent = new Set<string>()
function remember(ids: string[]) {
  for (const id of ids) recent.add(id)
  while (recent.size > 20) recent.delete(recent.values().next().value!)
}

export function PriceQuiz({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useGame()
  const [pair, setPair] = useState(() => dealPair(state.marketValues, 0, recent))
  const [answers, setAnswers] = useState<boolean[]>([])
  const [pick, setPick] = useState<number>()
  const locked = useRef(false)
  const next = useRef<HTMLButtonElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  const done = answers.length === difficulty.length
  const round = answers.length + (pick === undefined ? 1 : 0)
  const score = answers.filter(Boolean).length
  const paid = state.workSettlement?.id === 'priceQuiz' ? state.workSettlement.paid : undefined
  if (!pair) return <p role="status">No comparable market prices. Try again later.</p>
  const winner = pair[0].cents > pair[1].cents ? 0 : 1
  function answer(side: number) {
    if (!pair || locked.current || pick !== undefined || done) return
    locked.current = true
    remember(pair.map(c => c.skin.id))
    const correct = side === winner
    const tally = score + Number(correct)
    setAnswers([...answers, correct])
    setPick(side)
    playCue(state.settings, tally === 5 ? 'perfect' : correct ? 'correct' : 'miss')
    if (round === difficulty.length) {
      dispatch({ type: 'COMPLETE_WORK_MINIGAME', gameId: 'priceQuiz', performance: tally / difficulty.length })
    }
    requestAnimationFrame(() => next.current?.focus())
  }
  function advance() {
    if (done) return onClose()
    if (!locked.current) return
    setPair(dealPair(state.marketValues, answers.length, recent))
    setPick(undefined)
    locked.current = false
    playCue(state.settings, 'open')
    requestAnimationFrame(() => first.current?.focus())
  }
  return <section className="price-quiz" data-testid="priceQuiz-game" data-skip={state.settings.animationSpeed === 'skip' || !state.settings.animationsEnabled || state.settings.simplifiedAnimations}>
    <div className="pq-status" aria-live="polite">
      <span>Round {round} / 5</span>
      <div aria-hidden="true">{difficulty.map((_, i) => <i key={i} data-result={answers[i]} data-active={round === i+1}/>)}</div>
      <span>Score {score} / 5</span>
    </div>
    <h3>WHICH SKIN COSTS MORE?</h3>
    <p>Market prices at the start of each round, before wear and patterns.</p>
    <div className="pq-pair" key={round}>
      {pair.map(({ skin, cents }, side) => {
        const won = pick !== undefined && side === winner
        return <button key={skin.id} ref={side === 0 ? first : undefined} disabled={pick !== undefined}
          data-pick={side} data-result={pick === undefined ? undefined : won}
          style={{ '--grade': getSkinRarityColor(skin) } as CSSProperties}
          onClick={() => answer(side)}>
          <span className="pq-model" translate="no">{skin.weapon}</span>
          <AssetImage src={skin.image} alt="" loading="eager" />
          <strong translate="no">{skin.finish}</strong>
          <small>{getSkinRarityLabel(skin)}</small>
          {pick !== undefined && <b>{won ? <Check/> : <X/>}{formatCurrency(cents / 100)}</b>}
        </button>
      })}
    </div>
    <div className="pq-feedback">
      <div role="status" aria-atomic="true">
        {pick === undefined ? <span>Choose a skin</span> : <>
          <strong className={pick === winner ? 'text-cs-green' : 'text-orange-300'}>{pick === winner ? 'Correct!' : 'Not quite'}</strong>
          <span className="sr-only" translate="no">{pair.map(c => c.skin.finish + ' ' + formatCurrency(c.cents / 100)).join(', ')}</span>
          {done ? <span>Final score · {score}/5 {paid !== undefined && <b> · +{formatCurrency(paid)}</b>}</span>
            : <span>Price gap · {formatCurrency(Math.abs(pair[0].cents - pair[1].cents) / 100)}</span>}
        </>}
      </div>
      {pick !== undefined && <button ref={next} onClick={advance}>{done ? 'Finish' : 'Next round'} <ArrowRight size={17}/></button>}
    </div>
  </section>
}
