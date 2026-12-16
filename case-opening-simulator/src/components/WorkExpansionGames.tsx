import { getWorkPayMultiplier } from '../career/careerProgress'
import {
  Play,
} from 'lucide-react'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { useGame } from '../hooks/useGame'
import { formatCurrency } from '../utils/format'
import {
  calculateMiningPerformance,
  canMineBlock,
  generateMiningGrid,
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
