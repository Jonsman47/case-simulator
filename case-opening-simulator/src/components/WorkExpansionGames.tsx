import { getWorkPayMultiplier } from '../career/careerProgress'
import {
  CheckCircle2,
  CircuitBoard,
  Play,
  RotateCw,
} from 'lucide-react'
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { useGame } from '../hooks/useGame'
import { formatCurrency } from '../utils/format'
import {
  calculateCircuitPerformance,
  calculateMiningPerformance,
  canMineBlock,
  createCircuitPuzzle,
  generateMiningGrid,
  getCircuitConnections,
  getCircuitHint,
  getPoweredCircuitIds,
  isCircuitSolved,
  type MiningResource,
} from '../utils/workExpansion'
import { getWorkBaseReward, type WorkMiniGameId } from '../utils/workMinigames'
import { getSkillMinigameRewardMultiplier } from '../data/skills'
import { getClickIncomeMultiplier } from '../data/upgrades'

const workAsset = (name: string) => `${import.meta.env.BASE_URL}assets/work/${name}`

const miningImages: Record<MiningResource, string> = {
  coal: workAsset('ore-coal.png'),
  diamond: workAsset('ore-diamond.png'),
  dirt: workAsset('dirt-block.png'),
  gold: workAsset('ore-gold.png'),
  iron: workAsset('ore-iron.png'),
  stone: workAsset('ore-stone.png'),
}

function useRewardPreview(gameId: WorkMiniGameId, performance: number) {
  const { state } = useGame()
  return getWorkBaseReward(gameId, performance) *
    getWorkPayMultiplier(state.career) * getClickIncomeMultiplier(state.upgrades) *
    getSkillMinigameRewardMultiplier(state.learnedSkillNodeIds)
}

function ResultBanner({ performance, reward }: { performance: number; reward: number }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-cs-green bg-cs-green/10 px-3 py-2">
      <span className="inline-flex items-center gap-2 text-sm font-semibold text-cs-green"><CheckCircle2 size={16} /> Job complete</span>
      <span className="font-mono text-sm font-semibold text-cs-green">Score {Math.round(performance * 100)}% · +{formatCurrency(reward).replace(/\.00$/, '')}</span>
    </div>
  )
}

function StartJob({ children, icon, onStart }: { children: string; icon: ReactNode; onStart: () => void }) {
  return (
    <button className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 border border-rarity-special bg-rarity-special/10 px-4 text-sm font-semibold text-rarity-special transition hover:bg-rarity-special/20" onClick={onStart} type="button">
      {icon}{children}
    </button>
  )
}

export function DiamondMinerJob() {
  const { dispatch } = useGame()
  const [blocks, setBlocks] = useState(() => generateMiningGrid(1))
  const [minedIds, setMinedIds] = useState<Set<string>>(() => new Set())
  const [hits, setHits] = useState<Record<string, number>>({})
  const [resources, setResources] = useState<Partial<Record<MiningResource, number>>>({})
  const [strike,setStrike] = useState("")
  const [feedback, setFeedback] = useState("Points · Coal 1 · Iron 2 · Gold 4 · Diamond 9")
  const [actions, setActions] = useState(18)
  const [deepestRow, setDeepestRow] = useState(0)
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle')
  const [performance, setPerformance] = useState(0)
  const completedRef = useRef(false)
  const settled = useGame().state.workSettlement
  const preview = useRewardPreview('diamondMiner', performance)
  const reward = settled?.id === 'diamondMiner' ? settled.paid : preview
  const currentEarnings = useRewardPreview('diamondMiner', calculateMiningPerformance(resources, deepestRow))

  const complete = useCallback((score: number) => {
    if (completedRef.current) return
    completedRef.current = true
    setPerformance(score)
    setStatus('finished')
    dispatch({ type: 'COMPLETE_WORK_MINIGAME', gameId: 'diamondMiner', now: Date.now(), performance: score })
  }, [dispatch])

  function start() {
    completedRef.current = false
    setBlocks(generateMiningGrid(Math.floor(Math.random() * 0xffff_ffff)))
    setMinedIds(new Set())
    setHits({})
    setResources({})
    setActions(18)
    setDeepestRow(0)
    setPerformance(0)
    setStatus('running')
  }

  function mine(blockId: string) {
    if (status !== 'running' || actions <= 0 || minedIds.has(blockId)) return
    const block = blocks.find((candidate) => candidate.id === blockId)
    if (!block || !canMineBlock(block, minedIds)) return
    const nextActions = actions - 1
    const nextHitCount = (hits[blockId] ?? 0) + 1
    const nextHits = { ...hits, [blockId]: nextHitCount }
    let nextResources = resources
    let nextDepth = deepestRow

    if (nextHitCount >= block.hardness) {
      nextResources = { ...resources, [block.resource]: (resources[block.resource] ?? 0) + 1 }
      nextDepth = Math.max(deepestRow, block.row)
      setMinedIds(new Set(minedIds).add(block.id))
      setResources(nextResources)
      setDeepestRow(nextDepth)
    }

    setStrike(block.id)
    setFeedback(nextHitCount >= block.hardness ? '+1 ' + block.resource + ' · Depth ' + (block.row + 1) : block.resource + ' · Keep digging')
    setHits(nextHits)
    setActions(nextActions)
    if (nextActions <= 0) complete(calculateMiningPerformance(nextResources, nextDepth))
  }

  return (
    <section data-testid="diamondMiner-game">
      <div className="flex items-center gap-3">
        <img alt="Pixel pickaxe" className="h-10 w-10 shrink-0 object-contain [image-rendering:pixelated]" src={workAsset('pickaxe.png')} />
        <p className="text-sm text-cs-muted">Start at the top. You can dig downward or sideways. Gold edges mark your next moves. Numbers show hits left.</p>
      </div>
      {status === 'idle' ? <StartJob icon={<Play size={16} />} onStart={start}>Start mining</StartJob> : null}
      {status !== 'idle' ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
          <div className="grid grid-cols-6 gap-1 border border-cs-border bg-[#090d14] p-2 lg:w-[min(100%,calc((100dvh-15rem)*6/7))] lg:self-start" aria-label="Mining grid">
            {blocks.map((block) => {
              const mined = minedIds.has(block.id)
              const accessible = !mined && canMineBlock(block, minedIds)
              const damage = hits[block.id] ?? 0
              return <button data-ore={block.resource} data-dug={mined} aria-label={`${block.resource} block at depth ${block.row + 1}${accessible ? ', reachable' : ', out of reach'}`} className={`relative aspect-square min-w-0 border p-1 transition ${mined ? 'border-cs-green/30 bg-cs-green/5 opacity-20' : accessible ? 'border-rarity-special bg-cs-panel ring-1 ring-rarity-special/40 hover:-translate-y-0.5' : 'cursor-not-allowed border-cs-border/40 bg-black/25 opacity-35'}`} disabled={status !== 'running' || mined || !accessible} key={block.id} onClick={() => mine(block.id)} title={!mined && !accessible ? 'That block is out of reach.' : undefined} type="button">
                {!mined && <><img alt="" className="h-full w-full object-contain [image-rendering:pixelated]" src={miningImages[block.resource]} />{accessible && <span className="absolute right-0 top-0 rounded-bl bg-black/90 px-1 font-mono text-xs text-amber-300">{block.hardness - damage}</span>}</>}
                {strike===block.id && <span key={damage} className="mine-strike" aria-hidden="true">{mined?'+1':'✦'}</span>}
                {!mined && damage > 0 ? <span className="absolute inset-x-1 bottom-1 h-1 bg-black/50"><i className="block h-full bg-rarity-special" style={{ width: `${damage / block.hardness * 100}%` }} /></span> : null}
              </button>
            })}
          </div>
          <aside className="grid content-start gap-2 max-sm:row-start-1">
            <div className="h-1 bg-cs-border"><div className="h-full bg-cs-green transition-all" style={{width: actions / 18 * 100 + '%'}} /></div>
            <p aria-live="polite" className="text-xs capitalize text-cs-green">{feedback}</p>
            <div className="border border-cs-border bg-cs-panel p-3"><p className="font-mono text-[10px] uppercase text-cs-muted">Swings Left: {actions}</p><p className="mt-1 font-mono text-sm font-bold text-rarity-special">Current Earnings: {formatCurrency(currentEarnings)}</p></div>
            <div className="grid grid-cols-2 gap-2">{(['coal', 'iron', 'gold', 'diamond'] as const).map((resource) => <div className="flex items-center gap-2 border border-cs-border bg-cs-panel p-2" key={resource}><img alt="" className="h-7 w-7 [image-rendering:pixelated]" src={miningImages[resource]} /><span className="text-xs capitalize text-cs-text">{resource} · {resources[resource] ?? 0}</span></div>)}</div>
            <p className="font-mono text-xs uppercase text-cs-muted">Depth {deepestRow + 1}/7</p>
            {status === 'running' && minedIds.size > 0 ? <button className="min-h-10 border border-cs-border px-3 text-sm text-cs-text" onClick={() => complete(calculateMiningPerformance(resources, deepestRow))} type="button">Cash out safely</button> : null}
          </aside>
        </div>
      ) : null}
      {status === 'finished' ? <div className="mt-3 border border-cs-green bg-cs-green/10 p-3 text-cs-green" role="status"><p className="font-semibold">Mining Complete</p><p>You earned {formatCurrency(reward)}.</p></div> : null}
    </section>
  )
}

export { WarehouseRushJob, PackageDeliveryJob } from './Arcade'

const circuitPortClasses = {
  n: 'left-1/2 top-0 h-1/2 w-2 -translate-x-1/2',
  e: 'right-0 top-1/2 h-2 w-1/2 -translate-y-1/2',
  s: 'bottom-0 left-1/2 h-1/2 w-2 -translate-x-1/2',
  w: 'left-0 top-1/2 h-2 w-1/2 -translate-y-1/2',
} as const

export function CircuitRepairJob() {
  const { dispatch } = useGame()
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle')
  const [pieces, setPieces] = useState(() => createCircuitPuzzle(1))
  const [moves, setMoves] = useState(0)
  const [performance, setPerformance] = useState(0)
  const [selectedId, setSelectedId] = useState<string>()
  const [hintId, setHintId] = useState<string>()
  const [feedback, setFeedback] = useState('Connect every tile from INPUT to OUTPUT.')
  const completedRef = useRef(false)
  const settled = useGame().state.workSettlement
  const preview = useRewardPreview('circuitRepair', performance)
  const reward = settled?.id === 'circuitRepair' ? settled.paid : preview
  const solved = useMemo(() => isCircuitSolved(pieces), [pieces])
  const poweredIds = useMemo(() => getPoweredCircuitIds(pieces), [pieces])

  const complete = useCallback((score: number) => {
    if (completedRef.current) return
    completedRef.current = true; setPerformance(score); setStatus('finished')
    dispatch({ type: 'COMPLETE_WORK_MINIGAME', gameId: 'circuitRepair', now: Date.now(), performance: score })
  }, [dispatch])

  function start() { completedRef.current = false; setPieces(createCircuitPuzzle(Math.floor(Math.random() * 0xffff_ffff))); setMoves(0); setPerformance(0); setSelectedId(undefined); setHintId(undefined); setFeedback('Power starts at INPUT. Rotate tiles to extend the bright path.'); setStatus('running') }
  function rotate(id: string) {
    if (status !== 'running') return
    const nextMoves = moves + 1
    const nextPieces = pieces.map((piece) => piece.id === id ? { ...piece, rotation: (piece.rotation + 1) % 4 } : piece)
    setPieces(nextPieces); setMoves(nextMoves); setSelectedId(id); setHintId(undefined)
    const nextPoweredCount = getPoweredCircuitIds(nextPieces).size
    setFeedback(`Power reaches ${nextPoweredCount} of ${nextPieces.length} tiles.`)
    if (isCircuitSolved(nextPieces)) { setFeedback('Circuit stable — output powered!'); complete(calculateCircuitPerformance(nextMoves)) }
    else if (nextMoves >= 24) { setFeedback('Move limit reached. The circuit remains offline.'); complete(0) }
  }

  function showHint() {
    if (status !== 'running') return
    const hint = getCircuitHint(pieces)
    if (!hint) { setFeedback('All tile orientations are correct—trace the powered path.'); return }
    setHintId(hint.id)
    setSelectedId(hint.id)
    setFeedback(`Hint: rotate the highlighted tile at row ${hint.row + 1}, column ${hint.column + 1}.`)
  }

  return (
    <section data-testid="circuitRepair-game">
      <div className="flex items-start justify-between gap-3"><p className="text-sm text-cs-muted">Rotate components to carry power from the amber input to the green output. Finish within 24 moves.</p><CircuitBoard className="text-rarity-special" size={28} /></div>
      {status === 'idle' ? <StartJob icon={<Play size={16} />} onStart={start}>Start repair</StartJob> : null}
      {status !== 'idle' ? <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]"><div><div className="mb-2 flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase"><span className="border border-rarity-special bg-rarity-special/15 px-2 py-1 text-rarity-special">Input</span><span className="text-cs-muted">Follow the bright path</span><span className="border border-cs-green bg-cs-green/15 px-2 py-1 text-cs-green">Output</span></div><div className={`relative grid grid-cols-4 gap-2 border p-3 lg:w-[min(100%,calc(100dvh-17rem))] ${solved ? 'border-cs-green bg-cs-green/10 shadow-[0_0_28px_rgb(var(--cs-green)/0.2)]' : 'border-cs-border bg-[#08101a]'}`}><span className="absolute -left-2 top-[14%] h-2 w-4 bg-rarity-special shadow-glow" /><span className="absolute -right-2 bottom-[14%] h-2 w-4 bg-cs-green shadow-[0_0_12px_rgb(var(--cs-green))]" />{pieces.map((piece) => { const powered=poweredIds.has(piece.id); const selected=selectedId===piece.id; const hinted=hintId===piece.id; return <button aria-label={`Rotate circuit tile row ${piece.row + 1}, column ${piece.column + 1}${powered ? ', powered' : ', unpowered'}`} aria-pressed={selected} className={`relative aspect-square min-w-0 overflow-hidden border-2 bg-cs-panel transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-rarity-special ${hinted ? 'animate-pulse border-cs-amber shadow-[0_0_18px_rgb(var(--cs-amber)/0.45)] motion-reduce:animate-none' : selected ? 'border-rarity-special' : powered ? 'border-cs-green/80' : 'border-cs-border hover:border-rarity-special'}`} disabled={status !== 'running'} key={piece.id} onClick={() => rotate(piece.id)} type="button">{getCircuitConnections(piece).map((direction) => <span className={`absolute ${circuitPortClasses[direction]} ${powered ? 'bg-cs-green shadow-[0_0_10px_rgb(var(--cs-green))]' : 'bg-cs-muted/65'}`} key={direction} />)}<span className={`absolute left-1/2 top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border ${powered ? 'border-cs-green bg-cs-green text-[#06120b]' : 'border-cs-muted bg-cs-surface text-cs-muted'}`}><RotateCw size={12} /></span></button> })}</div><p aria-live="polite" className={`mt-2 min-h-6 text-sm font-semibold ${solved ? 'text-cs-green' : 'text-cs-muted'}`}>{feedback}</p></div><aside className="grid content-start gap-2"><div className="border border-cs-border bg-cs-panel p-3"><p className="font-mono text-[10px] uppercase text-cs-muted">Rotations</p><p className="mt-1 font-mono text-2xl text-rarity-special">{moves}/24</p></div><div className="border border-cs-border bg-cs-panel p-3"><p className="font-mono text-[10px] uppercase text-cs-muted">Powered tiles</p><p className="mt-1 font-mono text-lg text-cs-green">{poweredIds.size}/{pieces.length}</p></div><button className="inline-flex min-h-10 items-center justify-center gap-2 border border-cs-amber/70 px-3 text-sm font-semibold text-cs-amber transition hover:bg-cs-amber/10 disabled:opacity-50" disabled={status !== 'running'} onClick={showHint} type="button"><CircuitBoard size={15} /> Hint</button><p className="text-xs leading-5 text-cs-muted">Click a tile, or focus it and press Enter/Space, to rotate clockwise.</p></aside></div> : null}
      {status === 'finished' ? <ResultBanner performance={performance} reward={reward} /> : null}
    </section>
  )
}
