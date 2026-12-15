import { getWorkPayMultiplier } from '../career/careerProgress'
import { Box, BrainCircuit, Check, CircuitBoard, Clock3, Crosshair, Gem, Play, RotateCcw, Sparkles, Target, Trash2, Trophy, Plane, TrafficCone, X } from 'lucide-react'
import { Component, useCallback, useEffect, useRef, useState, type DragEvent, type ReactElement, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CircuitRepairJob, DiamondMinerJob, PackageDeliveryJob, WarehouseRushJob } from '../components/WorkExpansionGames'
import { GlossaryTerm } from '../components/GlossaryTerm'
import { getSkillMinigameRewardMultiplier } from '../data/skills'
import { getClickIncomeMultiplier } from '../data/upgrades'
import { useGame } from '../hooks/useGame'
import { formatCurrency } from '../utils/format'
import { createMemorySequence, getMemoryRoundSequence, memoryPadFrequencies, memoryRoundLengths } from '../utils/memoryCircuit'
import { writePoopCleanupLastCompleted } from '../utils/poopCleanupMinigame'
import { formatWorkCooldown, getPrecisionHitResult, getWorkBaseReward, getWorkMiniGameCooldownRemaining, workMiniGamesById, type WorkMiniGameId } from '../utils/workMinigames'

const poopIds = ['left', 'center', 'right'] as const
const boxIds = ['red', 'blue', 'green', 'yellow'] as const
const memoryPadLabels = ['Amber', 'Cyan', 'Violet', 'Green'] as const
const precisionAttempts = 5
const workAsset = (name: string) => `${import.meta.env.BASE_URL}assets/work/${name}`
type SortBoxId = (typeof boxIds)[number]

const sortBoxStyles: Record<SortBoxId, { box: string; container: string; sorted: string }> = {
  blue: { box: 'border-blue-200 bg-blue-600 text-white', container: 'border-blue-300 bg-blue-500/15 text-blue-100', sorted: 'border-blue-200 bg-blue-600 text-white' },
  green: { box: 'border-emerald-200 bg-emerald-600 text-white', container: 'border-emerald-300 bg-emerald-500/15 text-emerald-100', sorted: 'border-emerald-200 bg-emerald-600 text-white' },
  red: { box: 'border-red-200 bg-red-600 text-white', container: 'border-red-300 bg-red-500/15 text-red-100', sorted: 'border-red-200 bg-red-600 text-white' },
  yellow: { box: 'border-yellow-200 bg-yellow-400 text-slate-950', container: 'border-yellow-300 bg-yellow-400/15 text-yellow-100', sorted: 'border-yellow-200 bg-yellow-400 text-slate-950' },
}

const sortCrateImages: Record<SortBoxId, string> = {
  blue: workAsset('crate-blue.png'),
  green: workAsset('crate-green.png'),
  red: workAsset('crate-red.png'),
  yellow: workAsset('crate-yellow.png'),
}

const sortDockImages: Record<SortBoxId, string> = {
  blue: workAsset('sorting-dock-orange.png'),
  green: workAsset('sorting-dock-green.png'),
  red: workAsset('sorting-dock-red.png'),
  yellow: workAsset('sorting-dock-yellow.png'),
}

const memoryPadStyles = [
  'border-amber-300 bg-amber-400/15 text-amber-100',
  'border-cyan-300 bg-cyan-400/15 text-cyan-100',
  'border-violet-300 bg-violet-400/15 text-violet-100',
  'border-emerald-300 bg-emerald-400/15 text-emerald-100',
] as const

const memoryPadImages = [
  workAsset('memory-pad-yellow.png'),
  workAsset('memory-pad-blue.png'),
  workAsset('memory-pad-red.png'),
  workAsset('memory-pad-green.png'),
] as const

function getRewardMultiplier(upgrades: Parameters<typeof getClickIncomeMultiplier>[0], learnedSkillNodeIds: Parameters<typeof getSkillMinigameRewardMultiplier>[0]) {
  return getClickIncomeMultiplier(upgrades) * getSkillMinigameRewardMultiplier(learnedSkillNodeIds)
}

function getCurrentTimestamp() {
  return Date.now()
}

function formatWorkReward(value: number) {
  return formatCurrency(value).replace(/\.00$/, '')
}

function shuffle<T>(values: readonly T[]) {
  const result = [...values]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[swapIndex]] = [result[swapIndex], result[index]]
  }
  return result
}

function playWorkTone(enabled: boolean, volume: number, kind: 'good' | 'perfect' | 'miss') {
  if (!enabled || typeof AudioContext === 'undefined') return
  try {
    const context = new AudioContext()
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.frequency.value = kind === 'perfect' ? 880 : kind === 'good' ? 620 : 180
    gain.gain.value = Math.min(0.12, Math.max(0.02, volume * 0.1))
    oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + (kind === 'miss' ? 0.12 : 0.08))
    oscillator.addEventListener('ended', () => void context.close(), { once: true })
  } catch {
    // Optional audio feedback must not interrupt a completed job.
  }
}

export function WorkView() {
  const { state } = useGame()
  const [activeJob, setActiveJob] = useState<WorkMiniGameId>()
  const closeActiveJob = useCallback(() => setActiveJob(undefined), [])

  return (
    <section className="grid w-full min-w-0 gap-3" data-onboarding-target="work-jobs">
      <div className="flex flex-wrap items-end justify-between gap-3 border-l-4 border-cs-green pl-4">
        <div>
          <h1 className="mt-1 text-2xl font-semibold text-cs-text sm:text-3xl">Work</h1>
          <p className="mt-1 text-sm text-cs-muted">Play for cash and <GlossaryTerm term="careerXp" label="Career XP" />. Your level pays {getWorkPayMultiplier(state.career).toFixed(2)}× base pay. Try another job while one cools down.</p>
        </div>
        <div className="inline-flex items-center gap-2 border border-cs-border bg-cs-panel px-3 py-2 font-mono text-xs uppercase text-cs-muted"><Trophy size={15} /> 8 jobs · Free entry</div>
      </div>
      <div className="content-card-grid grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <JobOverviewCard description="Endless flight" gameId="packageDelivery" icon={<Plane size={18} />} onPlay={setActiveJob} thumbnail={workAsset('flight.svg')} />
        <JobOverviewCard description="Endless street run" gameId="warehouseRush" icon={<TrafficCone size={18} />} onPlay={setActiveJob} thumbnail={workAsset('crossing.svg')} />
        <JobOverviewCard description="Dig for deep ores" gameId="diamondMiner" icon={<Gem size={18} />} onPlay={setActiveJob} thumbnail={workAsset('ore-diamond.png')} />
        <JobOverviewCard description="Recall growing sequences" gameId="memoryCircuit" icon={<BrainCircuit size={18} />} onPlay={setActiveJob} thumbnail={workAsset('memory-pad-blue.png')} />
        <JobOverviewCard description="Reconnect the power path" gameId="circuitRepair" icon={<CircuitBoard size={18} />} onPlay={setActiveJob} thumbnail={workAsset('circuit-02.png')} />
        <JobOverviewCard description="Five timing attempts" gameId="precisionStrike" icon={<Crosshair size={18} />} onPlay={setActiveJob} thumbnail={workAsset('precision-target.png')} />
        <JobOverviewCard description="Match crates and docks" gameId="sortBoxes" icon={<Box size={18} />} onPlay={setActiveJob} thumbnail={workAsset('crate-red.png')} />
        <JobOverviewCard description="Clean and dispose" gameId="poopCleaning" icon={<Trash2 size={18} />} onPlay={setActiveJob} thumbnail={workAsset('trash-can.png')} />
      </div>
      {activeJob ? <WorkGameDialog gameId={activeJob} onClose={closeActiveJob} /> : null}
    </section>
  )
}

const jobInstructions: Record<WorkMiniGameId, string> = {
  poopCleaning: 'Clear each marked pile. Large targets make the rescue job comfortable with mouse, touch, or keyboard.',
  sortBoxes: 'Drag a crate to its matching dock, or select a crate and activate a dock. The orders change each run.',
  precisionStrike: 'Stop the moving marker inside the target. Time your click, tap or Space key to reach the bright center.',
  memoryCircuit: 'Wait until the sequence finishes playing. Then select the same buttons in the same order. Use the four buttons or number keys 1–4.',
  diamondMiner: 'Break reachable blocks to uncover valuable materials before you run out of swings.',
  packageDelivery: 'Tap to lift your finch through the gaps. Fly the daily course for a personal best.',
  warehouseRush: 'Hop across traffic. Rest on teal medians.',
  circuitRepair: 'Rotate circuit pieces to connect the input and output and restore power.',
}

function useWorkCooldown(gameId: WorkMiniGameId) {
  const { state } = useGame()
  const [now, setNow] = useState(() => Date.now())
  const cooldownRemaining = getWorkMiniGameCooldownRemaining(gameId, now, state.workMiniGameCooldowns)

  useEffect(() => {
    if (cooldownRemaining <= 0) return
    const intervalId = window.setInterval(() => setNow(Date.now()), 1_000)
    return () => window.clearInterval(intervalId)
  }, [cooldownRemaining])

  return cooldownRemaining
}

function JobOverviewCard({ description, gameId, icon, onPlay, thumbnail }: { description: string; gameId: WorkMiniGameId; icon: ReactNode; onPlay: (gameId: WorkMiniGameId) => void; thumbnail: string }) {
  const { state } = useGame()
  const definition = workMiniGamesById.get(gameId)
  const cooldownRemaining = useWorkCooldown(gameId)
  if (!definition) return null
  const economyMultiplier = getWorkPayMultiplier(state.career) * getRewardMultiplier(state.upgrades, state.learnedSkillNodeIds)
  const rewardMin = getWorkBaseReward(gameId, 0) * economyMultiplier
  const rewardMax = getWorkBaseReward(gameId, 1) * economyMultiplier
  const isAvailable = cooldownRemaining <= 0

  return <article className="group flex h-full min-h-0 min-w-0 flex-col border border-cs-border bg-cs-surface p-2.5 shadow-[0_10px_28px_rgb(0_0_0_/_0.16)] transition hover:-translate-y-0.5 hover:border-rarity-special/60" data-guide-target="work-job-card" data-layout-card="true">
    <div className="flex min-w-0 items-start gap-3">
      <span className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden border border-cs-border bg-[radial-gradient(circle,rgb(var(--cs-panel-muted)),rgb(var(--cs-bg)))]"><img alt={definition.name} className="h-10 w-10 object-contain transition group-hover:scale-105 [image-rendering:pixelated]" loading="lazy" src={thumbnail} /><i className="absolute bottom-1 right-1 grid h-5 w-5 place-items-center bg-cs-bg/90 text-rarity-special">{icon}</i></span>
      <div className="min-w-0">
        <p className="font-mono text-[10px] uppercase tracking-wide text-cs-muted">{description}</p>
        <h3 className="mt-1 text-lg font-semibold text-cs-text">{definition.name}</h3>
      </div>
    </div>
    <p className="mt-2 text-xs leading-5 text-cs-muted">{jobInstructions[gameId]}</p>
    <div className="mt-auto grid grid-cols-2 gap-2 pt-3">
      <div className="min-w-0 border border-cs-border bg-cs-panel px-2 py-1.5" data-guide-target="work-reward">
        <p className="font-mono text-[10px] uppercase text-cs-muted">Reward</p>
        <p className="mt-1 break-words font-mono text-xs font-semibold text-cs-green">{gameId === 'warehouseRush' || gameId === 'packageDelivery' ? 'Score · up to ' + formatWorkReward(24 * economyMultiplier) : <>+{formatWorkReward(rewardMin)}{rewardMax !== rewardMin ? `–${formatWorkReward(rewardMax)}` : ''}</>}</p>
      </div>
      <div className="min-w-0 border border-cs-border bg-cs-panel px-2 py-1.5 text-right" data-guide-target="work-cooldown">
        <p className="font-mono text-[10px] uppercase text-cs-muted">{isAvailable ? 'Status' : 'Available in'}</p>
        <p className={`mt-1 break-words font-mono text-xs font-semibold ${isAvailable ? 'text-cs-green' : 'text-cs-text'}`}>{isAvailable ? 'Ready' : formatWorkCooldown(cooldownRemaining)}</p>
      </div>
    </div>
    <button className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 border border-rarity-special bg-rarity-special/10 px-3 text-sm font-semibold text-rarity-special transition hover:bg-rarity-special/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rarity-special disabled:cursor-not-allowed disabled:border-cs-border disabled:bg-cs-panel disabled:text-cs-muted" data-guide-target="work-play" disabled={!isAvailable && gameId!=='packageDelivery' && gameId!=='warehouseRush'} onClick={() => onPlay(gameId)} type="button"><Play size={15} />{isAvailable ? `Play ${definition.name}` : gameId==='warehouseRush'||gameId==='packageDelivery'?'Practice · Score only':'On cooldown'}</button>
  </article>
}

function WorkGameDialog({ gameId, onClose }: { gameId: WorkMiniGameId; onClose: () => void }) {
  const definition = workMiniGamesById.get(gameId)
  const dialogRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return }
      if (event.key !== 'Tab') return
      const focusable = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? [])
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown); document.body.style.overflow = previousOverflow; previousFocus?.focus() }
  }, [onClose])

  if (!definition) return null
  return createPortal(
    <div className="fixed inset-0 z-[110] grid place-items-center bg-black/80 p-2 backdrop-blur-sm sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section aria-label={`${definition.name} minigame`} aria-modal="true" className="flex max-h-[calc(100dvh-1rem)] w-full max-w-4xl flex-col overflow-hidden border border-cs-border bg-cs-surface shadow-glow sm:max-h-[calc(100dvh-2rem)]" ref={dialogRef} role="dialog">
        <div className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-cs-border bg-cs-panel px-4 py-2">
          <div className="min-w-0"><h2 className="truncate text-lg font-semibold text-cs-text">{definition.name}</h2></div>
          <button aria-label={`Close ${definition.name}`} className="grid h-11 w-11 shrink-0 place-items-center border border-cs-border text-cs-muted transition hover:border-rarity-special hover:text-cs-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-rarity-special" onClick={onClose} ref={closeButtonRef} type="button"><X size={18} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4" data-testid="work-game-viewport">
          <WorkJobErrorBoundary title={definition.name}>
            {gameId === 'poopCleaning' ? <PoopCleaningJob /> : null}
            {gameId === 'sortBoxes' ? <SortBoxesJob /> : null}
            {gameId === 'precisionStrike' ? <PrecisionStrikeJob /> : null}
            {gameId === 'memoryCircuit' ? <MemoryCircuitJob /> : null}
            {gameId === 'diamondMiner' ? <DiamondMinerJob /> : null}
            {gameId === 'packageDelivery' ? <PackageDeliveryJob /> : null}
            {gameId === 'warehouseRush' ? <WarehouseRushJob /> : null}
            {gameId === 'circuitRepair' ? <CircuitRepairJob /> : null}
          </WorkJobErrorBoundary>
        </div>
      </section>
    </div>,
    document.body,
  )
}

class WorkJobErrorBoundary extends Component<{ children: ReactNode; title: string }, { hasError: boolean }> {
  state = { hasError: false }
  static getDerivedStateFromError() { return { hasError: true } }
  render() {
    if (!this.state.hasError) return this.props.children
    return <section className="border border-rarity-covert bg-cs-surface p-4"><h3 className="text-xl font-semibold text-cs-text">{this.props.title}</h3><p className="mt-2 text-sm text-cs-muted">This job hit a problem. No reward or cooldown was applied.</p><button className="mt-3 inline-flex min-h-11 items-center gap-2 border border-cs-border px-3 text-sm font-semibold text-cs-text hover:border-rarity-special" onClick={() => this.setState({ hasError: false })} type="button"><RotateCcw size={16} /> Reset job</button></section>
  }
}

function JobFrame({ children, description, gameId, icon, instructions, onReset, title }: { children: (isOnCooldown: boolean) => ReactElement; description: string; gameId: WorkMiniGameId; icon: ReactNode; instructions: string; onReset: () => void; title: string }) {
  const { state } = useGame()
  const [now, setNow] = useState(() => Date.now())
  const cooldownRemaining = getWorkMiniGameCooldownRemaining(gameId, now, state.workMiniGameCooldowns)
  const isOnCooldown = cooldownRemaining > 0
  const [openedWhileAvailable] = useState(() => !isOnCooldown)
  const wasOnCooldownRef = useRef(isOnCooldown)
  const economyMultiplier = getWorkPayMultiplier(state.career) * getRewardMultiplier(state.upgrades, state.learnedSkillNodeIds)
  const rewardMin = getWorkBaseReward(gameId, 0) * economyMultiplier
  const rewardMax = getWorkBaseReward(gameId, 1) * economyMultiplier

  useEffect(() => {
    if (!isOnCooldown) return
    const intervalId = window.setInterval(() => setNow(Date.now()), 1_000)
    return () => window.clearInterval(intervalId)
  }, [isOnCooldown])
  useEffect(() => { if (wasOnCooldownRef.current && !isOnCooldown) onReset(); wasOnCooldownRef.current = isOnCooldown }, [isOnCooldown, onReset])

  return <section className="min-w-0" data-testid={`${gameId}-game`}>
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-3 max-[360px]:hidden"><span className="grid h-11 w-11 shrink-0 place-items-center border border-cs-border bg-cs-panel text-rarity-special">{icon}</span><div className="min-w-0"><p className="font-mono text-[10px] uppercase tracking-wide text-cs-muted">{description}</p><h3 className="mt-1 text-xl font-semibold text-cs-text">{title}</h3></div></div><div className="shrink-0 border border-cs-border bg-cs-panel px-3 py-2 text-right"><p className="font-mono text-[10px] uppercase text-cs-muted">Reward</p><p className="mt-1 whitespace-nowrap font-mono text-sm font-semibold text-cs-green">+{formatWorkReward(rewardMin)}{rewardMax !== rewardMin ? `–${formatWorkReward(rewardMax)}` : ''}</p></div></div>
    <p className="mt-2 text-sm leading-5 text-cs-muted">{instructions}</p>
    {isOnCooldown && !openedWhileAvailable ? <div className="mt-3 flex min-h-24 items-center justify-between gap-4 border border-cs-border bg-cs-panel px-4 py-4"><div><p className="font-mono text-[10px] uppercase text-cs-muted">Available in</p><p className="mt-1 font-mono text-xl font-semibold text-cs-text">{formatWorkCooldown(cooldownRemaining)}</p></div><Clock3 className="text-cs-muted" size={28} /></div> : children(isOnCooldown)}
  </section>
}

function PoopCleaningJob() {
  const [cleanedIds, setCleanedIds] = useState<Set<string>>(() => new Set())
  const [heldId, setHeldId] = useState<string>()
  const [successMessage, setSuccessMessage] = useState<string>()
  const [errorMessage, setErrorMessage] = useState<string>()
  const completedRef = useRef(false)
  const { dispatch, state } = useGame()
  const reset = useCallback(() => { completedRef.current = false; setCleanedIds(new Set()); setHeldId(undefined); setErrorMessage(undefined); setSuccessMessage(undefined) }, [])
  function disposePoop(poopId = heldId) {
    if (!poopId || completedRef.current || cleanedIds.has(poopId)) return
    const nextIds = new Set(cleanedIds); nextIds.add(poopId); setCleanedIds(nextIds); setHeldId(undefined); setErrorMessage(undefined)
    if (nextIds.size !== poopIds.length) return
    const completedAt = getCurrentTimestamp(); completedRef.current = true
    try { writePoopCleanupLastCompleted(completedAt); dispatch({ type: 'COMPLETE_WORK_MINIGAME', gameId: 'poopCleaning', now: completedAt }); setSuccessMessage(`Yard cleared. +${formatWorkReward(getWorkBaseReward('poopCleaning') * getWorkPayMultiplier(state.career) * getRewardMultiplier(state.upgrades, state.learnedSkillNodeIds))}`) }
    catch { completedRef.current = false; setErrorMessage('Poop Cleaning hit a problem. No reward or cooldown was applied.') }
  }
  function pickUpPoop(poopId: string) {
    if (completedRef.current || cleanedIds.has(poopId)) return
    setHeldId(poopId); setErrorMessage(undefined)
  }
  return <JobFrame description="3 targets · 3 minute cooldown" gameId="poopCleaning" icon={<Trash2 size={20} />} instructions="Pick up a pile, then drag it into the trash can. On touch or keyboard, select a pile and activate the trash can." onReset={reset} title="Poop Cleaning">{() => <><div aria-label="Poop cleaning grass field" className="mt-3 grid min-h-44 grid-cols-[1fr_auto] gap-3 overflow-hidden border border-cs-border bg-[linear-gradient(135deg,rgb(44_122_72)_0_25%,rgb(35_104_64)_25%_50%,rgb(44_122_72)_50%_75%,rgb(35_104_64)_75%)] bg-[length:46px_46px] p-3 sm:gap-5"><div className="grid grid-cols-3 items-end gap-2 sm:gap-4">{poopIds.map((poopId, index) => { const isCleaned = cleanedIds.has(poopId); const isHeld = heldId === poopId; return <button aria-label={isCleaned ? `Poop ${index + 1} disposed` : `Pick up poop ${index + 1}`} aria-pressed={isHeld} className={`grid min-h-20 min-w-0 place-items-center border p-2 transition-all ${isCleaned ? 'border-cs-green bg-cs-green/20 text-cs-green' : isHeld ? 'scale-95 border-rarity-special bg-rarity-special/20 shadow-glow' : 'border-cs-border bg-cs-panel/95 shadow-glow hover:-translate-y-1 hover:border-cs-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-cs-green'}`} disabled={isCleaned} draggable={!isCleaned} key={poopId} onClick={() => pickUpPoop(poopId)} onDragStart={(event) => { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', poopId); pickUpPoop(poopId) }} type="button">{isCleaned ? <Check size={28} /> : <PoopPileIcon />}</button> })}</div><button aria-label={heldId ? 'Dispose selected poop in trash can' : 'Trash can — select a poop first'} className={`grid min-h-32 w-24 place-items-center border-2 border-dashed p-2 text-center transition sm:w-32 ${heldId ? 'border-rarity-special bg-cs-panel/95 text-rarity-special shadow-glow hover:bg-rarity-special/15' : 'border-cs-border bg-cs-panel/80 text-cs-muted'}`} onClick={() => disposePoop()} onDragOver={(event) => { if (heldId) event.preventDefault() }} onDrop={(event) => { event.preventDefault(); disposePoop(event.dataTransfer.getData('text/plain') || heldId) }} type="button"><span><img alt="Green trash can" className={`mx-auto h-20 w-20 object-contain transition [image-rendering:pixelated] ${heldId ? 'work-trash-ready' : ''}`} src={workAsset('trash-can.png')} /><span className="mt-1 block font-mono text-[10px] font-bold uppercase">{heldId ? 'Drop here' : 'Trash can'}</span></span></button></div><p aria-live="polite" className="mt-2 text-xs text-cs-muted">{heldId ? 'Pile picked up. Drag it here or activate the trash can.' : 'Select one of the remaining piles.'}</p><ProgressFooter errorMessage={errorMessage} progressLabel={`${cleanedIds.size} / ${poopIds.length} disposed`} successMessage={successMessage} /></>}</JobFrame>
}

function SortBoxesJob() {
  const { dispatch, state } = useGame()
  const [isStarted, setIsStarted] = useState(false)
  const [boxOrder, setBoxOrder] = useState<SortBoxId[]>([...boxIds])
  const [binOrder, setBinOrder] = useState<SortBoxId[]>([...boxIds])
  const [selectedBox, setSelectedBox] = useState<SortBoxId>()
  const [sortedIds, setSortedIds] = useState<Set<SortBoxId>>(() => new Set())
  const [successMessage, setSuccessMessage] = useState<string>()
  const [errorMessage, setErrorMessage] = useState<string>()
  const completedRef = useRef(false)
  const reset = useCallback(() => { completedRef.current = false; setIsStarted(false); setSelectedBox(undefined); setSortedIds(new Set()); setErrorMessage(undefined); setSuccessMessage(undefined) }, [])
  function startRound() { setBoxOrder(shuffle(boxIds)); setBinOrder(shuffle(boxIds)); setSelectedBox(undefined); setSortedIds(new Set()); setErrorMessage(undefined); setSuccessMessage(undefined); setIsStarted(true) }
  function dropBox(boxId: SortBoxId, containerId: SortBoxId) {
    if (completedRef.current || sortedIds.has(boxId)) return
    if (boxId !== containerId) { setSelectedBox(undefined); setErrorMessage('Wrong bin — match the color label and try again.'); return }
    const nextIds = new Set(sortedIds); nextIds.add(boxId); setSortedIds(nextIds); setSelectedBox(undefined); setErrorMessage(undefined)
    if (nextIds.size !== boxIds.length) return
    const completedAt = getCurrentTimestamp(); completedRef.current = true
    try { dispatch({ type: 'COMPLETE_WORK_MINIGAME', gameId: 'sortBoxes', now: completedAt }); setSuccessMessage(`All four boxes sorted. +${formatWorkReward(getWorkBaseReward('sortBoxes') * getWorkPayMultiplier(state.career) * getRewardMultiplier(state.upgrades, state.learnedSkillNodeIds))}`) }
    catch { completedRef.current = false; setErrorMessage('Sort Boxes hit a problem. No reward or cooldown was applied.') }
  }
  function onDrop(event: DragEvent<HTMLButtonElement>, containerId: SortBoxId) { event.preventDefault(); const id = getSortBoxId(event.dataTransfer.getData('text/plain')) ?? selectedBox; if (id) dropBox(id, containerId) }
  return <JobFrame description="Color matching · 20 minute cooldown" gameId="sortBoxes" icon={<Box size={20} />} instructions="Drag a crate to its matching dock, or select a crate and activate a dock. The orders change each run." onReset={reset} title="Sort Boxes">{() => <>
    {!isStarted ? <StartPanel action="Start Sort Boxes" icon={<Play size={16} />} onStart={startRound} text="Four visual crates, four clearly separated docks. Wrong matches return safely." /> : (
      <div className="mt-3 grid gap-3 border border-cs-border bg-cs-bg p-3">
        <p className="font-mono text-[10px] uppercase text-cs-muted">Unsorted crates</p>
        <div aria-label="Sort Boxes crates" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {boxOrder.map((boxId) => <button aria-label={`${capitalize(boxId)} box`} aria-pressed={selectedBox === boxId} className={`grid min-h-20 min-w-0 place-items-center border-2 px-2 font-mono text-xs font-bold uppercase transition ${sortedIds.has(boxId) ? 'pointer-events-none scale-95 opacity-25' : 'hover:-translate-y-1'} ${selectedBox === boxId ? 'ring-2 ring-rarity-special ring-offset-2 ring-offset-cs-bg' : ''} ${sortBoxStyles[boxId].box}`} data-position-key={`box-${boxOrder.indexOf(boxId)}`} draggable={!sortedIds.has(boxId)} key={boxId} onClick={() => { if (!sortedIds.has(boxId)) { setSelectedBox(boxId); setErrorMessage(undefined) } }} onDragStart={(event) => { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', boxId); setSelectedBox(boxId) }} type="button">
            {sortedIds.has(boxId) ? <Check size={20} /> : <span className="grid place-items-center gap-1"><img alt="" className="h-12 w-12 object-contain [image-rendering:pixelated]" src={sortCrateImages[boxId]} /><span>{boxId}</span></span>}
          </button>)}
        </div>
        <div className="h-px bg-cs-border" />
        <p className="font-mono text-[10px] uppercase text-cs-muted">Loading docks</p>
        <div aria-label="Sort Boxes sorting area" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {binOrder.map((boxId) => <button aria-label={`${capitalize(boxId)} container`} className={`grid min-h-24 min-w-0 place-items-center border-2 border-dashed p-2 text-center font-mono text-xs font-bold uppercase transition hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rarity-special ${selectedBox && selectedBox !== boxId ? 'opacity-70' : ''} ${sortBoxStyles[boxId].container}`} data-position-key={`container-${binOrder.indexOf(boxId)}`} key={boxId} onClick={() => { if (selectedBox) dropBox(selectedBox, boxId) }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => onDrop(event, boxId)} type="button">
            {sortedIds.has(boxId) ? <span className={`inline-flex items-center gap-1 border px-2 py-2 ${sortBoxStyles[boxId].sorted}`}><Check size={14} /> loaded</span> : <span className="grid place-items-center gap-1"><img alt="" className="h-12 w-12 object-contain [image-rendering:pixelated]" src={sortDockImages[boxId]} /><span>{boxId} dock</span></span>}
          </button>)}
        </div>
      </div>
    )}
    <ProgressFooter errorMessage={errorMessage} progressLabel={`Sorted ${sortedIds.size}/${boxIds.length}`} successMessage={successMessage} />
  </>}</JobFrame>
}

function PrecisionStrikeJob() {
  const { dispatch, state } = useGame()
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle')
  const [attempt, setAttempt] = useState(0)
  const [indicator, setIndicator] = useState(0)
  const [target, setTarget] = useState(50)
  const [scores, setScores] = useState<number[]>([])
  const [accuracies, setAccuracies] = useState<number[]>([])
  const [feedback, setFeedback] = useState('')
  const positionRef = useRef(0); const directionRef = useRef(1); const lastFrameRef = useRef(0); const frameRef = useRef<number | undefined>(undefined); const completedRef = useRef(false)
  const reset = useCallback(() => { completedRef.current = false; setStatus('idle'); setAttempt(0); setIndicator(0); setScores([]); setAccuracies([]); setFeedback('') }, [])
  const finishAttempt = useCallback(() => {
    if (status !== 'running' || completedRef.current) return
    const distance = Math.abs(positionRef.current - target)
    const hit = getPrecisionHitResult(distance)
    const score = hit.score
    playWorkTone(state.settings.soundEnabled, state.settings.soundVolume, distance <= 3 ? 'perfect' : distance <= 10 ? 'good' : 'miss')
    const nextScores = [...scores, score]; setScores(nextScores); setAccuracies((values) => [...values, distance]); setFeedback(`${hit.label} · ${distance.toFixed(2)}% off`)
    if (attempt + 1 >= precisionAttempts) { const performance = nextScores.reduce((sum, value) => sum + value, 0) / precisionAttempts; completedRef.current = true; setStatus('finished'); dispatch({ type: 'COMPLETE_WORK_MINIGAME', gameId: 'precisionStrike', now: getCurrentTimestamp(), performance }); return }
    setAttempt((value) => value + 1); setTarget(18 + Math.random() * 64); positionRef.current = Math.random() > 0.5 ? 0 : 100; directionRef.current = positionRef.current === 0 ? 1 : -1; setIndicator(positionRef.current)
  }, [attempt, dispatch, scores, state.settings.soundEnabled, state.settings.soundVolume, status, target])
  useEffect(() => {
    if (status !== 'running') return
    lastFrameRef.current = performance.now()
    const tick = (timestamp: number) => { const delta = Math.min(40, timestamp - lastFrameRef.current); lastFrameRef.current = timestamp; let next = positionRef.current + directionRef.current * delta * (0.05 + attempt * 0.006); if (next >= 100) { next = 100; directionRef.current = -1 } else if (next <= 0) { next = 0; directionRef.current = 1 } positionRef.current = next; setIndicator(next); frameRef.current = window.requestAnimationFrame(tick) }
    frameRef.current = window.requestAnimationFrame(tick); return () => { if (frameRef.current) window.cancelAnimationFrame(frameRef.current) }
  }, [attempt, status])
  useEffect(() => { if (status !== 'running') return; const onKeyDown = (event: KeyboardEvent) => { if (event.code === 'Space' && !event.repeat) { event.preventDefault(); finishAttempt() } }; window.addEventListener('keydown', onKeyDown); return () => window.removeEventListener('keydown', onKeyDown) }, [finishAttempt, status])
  function start() { completedRef.current = false; positionRef.current = 0; directionRef.current = 1; setIndicator(0); setTarget(18 + Math.random() * 64); setAttempt(0); setScores([]); setAccuracies([]); setFeedback(''); setStatus('running') }
  const performanceScore = scores.length ? scores.reduce((sum, value) => sum + value, 0) / precisionAttempts : 0
  const reward = state.workSettlement?.id === 'precisionStrike' ? state.workSettlement.paid : getWorkBaseReward('precisionStrike', performanceScore) * getWorkPayMultiplier(state.career) * getRewardMultiplier(state.upgrades, state.learnedSkillNodeIds)
  return <JobFrame description="Reflex timing · 8 minute cooldown" gameId="precisionStrike" icon={<Crosshair size={20} />} instructions="Stop near the center. Bullseye (≤0.75%) earns 100%, Perfect (≤3%) earns 88%, and Good (≤10%) earns 62%. Five attempts set the payout." onReset={reset} title="Precision Strike">{() => status === 'idle' ? <StartPanel action="Start Precision Strike" icon={<Target size={16} />} onStart={start} text="Press Space, click, or tap. Target positions change each attempt; only measured timing accuracy affects the score." /> : <div className="mt-3 flex min-h-56 flex-col justify-center border border-cs-border bg-cs-bg p-3 sm:p-4"><div className="flex min-h-8 flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase text-cs-muted"><span>Attempt {Math.min(attempt + 1, precisionAttempts)} / {precisionAttempts}</span><span aria-live="assertive" className={feedback.startsWith('Bullseye') ? 'font-semibold text-rarity-special' : feedback ? 'font-semibold text-cs-green' : ''} role="status">{feedback || 'Track the marker'}</span></div><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] uppercase text-cs-muted"><span className="inline-flex items-center gap-1"><i className="h-2 w-3 bg-white" /> Bullseye ≤0.75%</span><span className="inline-flex items-center gap-1"><i className="h-2 w-3 bg-rarity-special/70" /> Perfect ≤3%</span><span className="inline-flex items-center gap-1"><i className="h-2 w-3 bg-cs-green/40" /> Good ≤10%</span></div><button aria-label="Stop precision marker" className="relative mt-3 block h-24 w-full touch-manipulation overflow-hidden border border-cs-border bg-[linear-gradient(90deg,rgb(var(--cs-panel)),rgb(var(--cs-surface)),rgb(var(--cs-panel)))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-rarity-special" disabled={status === 'finished'} onClick={finishAttempt} type="button"><span className="absolute inset-y-0 w-[20%] -translate-x-1/2 bg-cs-green/20" style={{ left: `${target}%` }} /><span className="absolute inset-y-0 w-[6%] -translate-x-1/2 bg-rarity-special/40 shadow-glow" style={{ left: `${target}%` }} /><img alt="" className="pointer-events-none absolute top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 object-contain opacity-80" src={workAsset('precision-target.png')} style={{ left: `${target}%` }} /><span className="absolute inset-y-0 w-1 -translate-x-1/2 bg-white shadow-[0_0_12px_white]" style={{ left: `${indicator}%` }} /></button><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div className="flex gap-1" aria-label="Precision attempt scores">{Array.from({ length: precisionAttempts }, (_, index) => <span aria-label={accuracies[index] === undefined ? `Attempt ${index + 1} pending` : `Attempt ${index + 1}: ${accuracies[index].toFixed(2)} percent from center`} className={`h-2 w-10 max-w-[16vw] ${scores[index] === undefined ? 'bg-cs-border' : scores[index] >= 1 ? 'bg-white shadow-glow' : scores[index] >= 0.88 ? 'bg-rarity-special' : scores[index] >= 0.62 ? 'bg-cs-green' : 'bg-rarity-covert'}`} key={index} />)}</div>{status === 'finished' ? <p className="font-mono text-sm font-semibold text-cs-green">Score {Math.round(performanceScore * 100)}% · +{formatWorkReward(reward)}</p> : <span className="text-xs text-cs-muted">Space / click / tap</span>}</div></div>}</JobFrame>
}

function MemoryCircuitJob() {
  const { dispatch, state } = useGame()
  const [phase, setPhase] = useState<'idle' | 'countdown' | 'showing' | 'input' | 'transition' | 'finished'>('idle')
  const [countdown, setCountdown] = useState(3); const [round, setRound] = useState(0); const [sequence, setSequence] = useState<number[]>([]); const [displayIndex, setDisplayIndex] = useState(0); const [isFlashOn, setIsFlashOn] = useState(false); const [inputIndex, setInputIndex] = useState(0); const [litPad, setLitPad] = useState<number>(); const [earnedSteps, setEarnedSteps] = useState(0); const [feedback, setFeedback] = useState(''); const completedRef = useRef(false)
  const fullSequenceRef = useRef<number[]>([])
  const audioRef = useRef<AudioContext | null>(null)
  const transitionTimerRef = useRef<number | undefined>(undefined)
  const flashTimerRef = useRef<number | undefined>(undefined)
  const totalSteps = memoryRoundLengths.reduce((sum, value) => sum + value, 0)
  const playPad = useCallback((pad: number) => {
    if (!state.settings.soundEnabled || state.settings.soundVolume <= 0 || typeof AudioContext === 'undefined') return
    try {
      const context = audioRef.current
      if (!context) return
      if (context.state === 'suspended') void context.resume()
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const at = context.currentTime
      oscillator.type = 'sine'
      oscillator.frequency.value = memoryPadFrequencies[pad]
      gain.gain.setValueAtTime(Math.min(0.11, state.settings.soundVolume * 0.11), at)
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18)
      oscillator.connect(gain); gain.connect(context.destination)
      oscillator.start(at); oscillator.stop(at + 0.18)
    } catch { /* Sound is optional; visual playback remains authoritative. */ }
  }, [state.settings.soundEnabled, state.settings.soundVolume])
  useEffect(() => () => {
    window.clearTimeout(transitionTimerRef.current)
    window.clearTimeout(flashTimerRef.current)
    if (audioRef.current) void audioRef.current.close()
  }, [])
  const reset = useCallback(() => { window.clearTimeout(transitionTimerRef.current); window.clearTimeout(flashTimerRef.current); completedRef.current = false; fullSequenceRef.current = []; setPhase('idle'); setCountdown(3); setRound(0); setSequence([]); setDisplayIndex(0); setIsFlashOn(false); setInputIndex(0); setLitPad(undefined); setEarnedSteps(0); setFeedback('') }, [])
  const beginRound = useCallback((nextRound: number) => { setRound(nextRound); setSequence(getMemoryRoundSequence(fullSequenceRef.current, nextRound)); setDisplayIndex(0); setInputIndex(0); setLitPad(undefined); setIsFlashOn(false); setCountdown(3); setFeedback('Get ready'); setPhase('countdown') }, [])
  useEffect(() => {
    if (phase !== 'countdown') return
    const timeout = window.setTimeout(() => {
      if (countdown > 1) { setCountdown((value) => value - 1); return }
      setFeedback('Watch the sequence.'); setDisplayIndex(0); setLitPad(sequence[0]); playPad(sequence[0]); setIsFlashOn(true); setPhase('showing')
    }, 650)
    return () => window.clearTimeout(timeout)
  }, [countdown, phase, playPad, sequence])
  useEffect(() => {
    if (phase !== 'showing' || sequence.length === 0) return
    const timeout = window.setTimeout(() => {
      if (isFlashOn) { setLitPad(undefined); setIsFlashOn(false); return }
      const nextIndex = displayIndex + 1
      if (nextIndex >= sequence.length) { setFeedback('Your turn! Repeat the same order.'); setPhase('input'); return }
      setDisplayIndex(nextIndex); setLitPad(sequence[nextIndex]); playPad(sequence[nextIndex]); setIsFlashOn(true)
    }, isFlashOn ? 480 : 260)
    return () => window.clearTimeout(timeout)
  }, [displayIndex, isFlashOn, phase, playPad, sequence])
  const finishGame = useCallback((finalSteps: number) => { if (completedRef.current) return; const performance = finalSteps / totalSteps; completedRef.current = true; setPhase('finished'); setFeedback('Job Complete!'); dispatch({ type: 'COMPLETE_WORK_MINIGAME', gameId: 'memoryCircuit', now: getCurrentTimestamp(), performance }) }, [dispatch, totalSteps])
  const choosePad = useCallback((pad: number) => {
    if (phase !== 'input' || completedRef.current) return
    playPad(pad); setLitPad(pad); window.clearTimeout(flashTimerRef.current); flashTimerRef.current = window.setTimeout(() => setLitPad(undefined), 140)
    if (pad !== sequence[inputIndex]) { setFeedback(`Not quite. The sequence was ${sequence.map((value) => memoryPadLabels[value]).join(' — ')}.`); setPhase('transition'); if (round + 1 >= memoryRoundLengths.length) finishGame(earnedSteps); else transitionTimerRef.current = window.setTimeout(() => beginRound(round + 1), 1200); return }
    const nextSteps = earnedSteps + 1; setEarnedSteps(nextSteps)
    if (inputIndex + 1 >= sequence.length) { if (round + 1 >= memoryRoundLengths.length) finishGame(nextSteps); else { setFeedback('Correct! One more input has been added.'); setPhase('transition'); transitionTimerRef.current = window.setTimeout(() => beginRound(round + 1), 700) } } else { setFeedback(`Correct · ${inputIndex + 1}/${sequence.length}`); setInputIndex((value) => value + 1) }
  }, [beginRound, earnedSteps, finishGame, inputIndex, phase, playPad, round, sequence])
  useEffect(() => { if (phase !== 'input') return; const onKeyDown = (event: KeyboardEvent) => { const pad = Number(event.key) - 1; if (pad >= 0 && pad < 4) choosePad(pad) }; window.addEventListener('keydown', onKeyDown); return () => window.removeEventListener('keydown', onKeyDown) }, [choosePad, phase])
  const performanceScore = earnedSteps / totalSteps
  const reward = state.workSettlement?.id === 'memoryCircuit' ? state.workSettlement.paid : getWorkBaseReward('memoryCircuit', performanceScore) * getWorkPayMultiplier(state.career) * getRewardMultiplier(state.upgrades, state.learnedSkillNodeIds)
  return <JobFrame description="Memory sequence · 15 minute cooldown" gameId="memoryCircuit" icon={<BrainCircuit size={20} />} instructions="Watch the lights, remember the order and repeat the sequence." onReset={reset} title="Memory Circuit">{() => phase === 'idle' ? <StartPanel action="Start Memory Circuit" icon={<Sparkles size={16} />} onStart={() => { completedRef.current = false; setEarnedSteps(0); fullSequenceRef.current = createMemorySequence(); if (state.settings.soundEnabled && typeof AudioContext !== 'undefined') { try { audioRef.current ??= new AudioContext(); if (audioRef.current.state === 'suspended') void audioRef.current.resume() } catch { /* Browser audio permission is optional. */ } } beginRound(0) }} text="Watch the lights, remember the order and repeat the sequence." /> : (
    <div className="relative mt-3 flex min-h-[18rem] flex-col border border-cs-border bg-cs-bg p-3 sm:p-4">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase text-cs-muted"><span>Round {round + 1} of {memoryRoundLengths.length} · Signal {phase === 'showing' ? Math.min(displayIndex + 1, sequence.length) : Math.min(inputIndex + 1, sequence.length)} / {sequence.length}</span><span aria-live="assertive" className={`font-semibold ${phase === 'input' ? 'text-cs-green' : phase === 'showing' || phase === 'countdown' ? 'text-rarity-special' : 'text-cs-muted'}`} role="status">{phase === 'countdown' ? `Starting in ${countdown}` : feedback}</span></div>
      {phase === 'countdown' ? <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-cs-bg/75"><span className="grid h-24 w-24 place-items-center border-2 border-rarity-special bg-cs-surface font-mono text-5xl font-bold text-rarity-special shadow-glow">{countdown}</span></div> : null}
      <div aria-label="Memory Circuit controls" className="mt-3 grid flex-1 grid-cols-2 gap-2 sm:gap-3">
        {memoryPadLabels.map((label, index) => <button aria-label={`Memory pad ${index + 1}: ${label}`} aria-pressed={litPad === index} data-active={litPad === index ? 'true' : 'false'} className={`relative min-h-20 overflow-hidden border-2 font-mono text-xs font-bold uppercase transition-[background-color,box-shadow,transform,border-color] ${memoryPadStyles[index]} ${litPad === index ? 'z-10 scale-[1.035] border-white bg-white/70 text-slate-950 shadow-[0_0_38px_rgb(255_255_255_/_0.85)] ring-4 ring-white/90' : 'opacity-80'} ${phase !== 'input' ? 'cursor-default' : 'hover:opacity-100 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white'}`} disabled={phase !== 'input'} key={label} onClick={() => choosePad(index)} type="button">
          <img alt="" className={`absolute inset-0 h-full w-full object-fill transition ${litPad === index ? 'brightness-150 saturate-150' : 'opacity-55'}`} src={memoryPadImages[index]} />
          <span className="relative z-[1] block text-lg">{index + 1}</span><span className="relative z-[1]">{label}</span>
        </button>)}
      </div>
      <div className="mt-3 flex min-h-8 flex-wrap items-center justify-between gap-3"><span className="font-mono text-xs uppercase text-cs-muted">Recall {earnedSteps}/{totalSteps}</span>{phase === 'finished' ? <span className="font-mono text-sm font-semibold text-cs-green">Score {Math.round(performanceScore * 100)}% · +{formatWorkReward(reward)}</span> : <span className="text-xs text-cs-muted">Keyboard 1–4 / tap · input locked while watching</span>}</div>
    </div>
  )}</JobFrame>
}

function StartPanel({ action, icon, onStart, text }: { action: string; icon: ReactNode; onStart: () => void; text: string }) {
  return <div className="mt-4 flex min-h-28 flex-col items-start justify-between gap-4 border border-cs-border bg-cs-bg p-4 sm:flex-row sm:items-center"><p className="max-w-md text-sm text-cs-muted">{text}</p><button className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 border border-rarity-special bg-rarity-special/10 px-4 text-sm font-semibold text-rarity-special transition hover:bg-rarity-special/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rarity-special" onClick={onStart} type="button">{icon}{action}</button></div>
}
function getSortBoxId(value: string): SortBoxId | undefined { return boxIds.find((boxId) => boxId === value) }
function capitalize(value: string) { return `${value.charAt(0).toUpperCase()}${value.slice(1)}` }
function ProgressFooter({ errorMessage, progressLabel, successMessage }: { errorMessage?: string; progressLabel: string; successMessage?: string }) { return <><div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-3 border border-cs-border bg-cs-panel px-3 py-2"><span className="font-mono text-xs uppercase text-cs-muted">Progress</span><span className="min-w-0 font-mono text-sm font-semibold text-cs-green">{progressLabel}</span></div>{successMessage ? <p className="mt-3 border border-cs-green bg-cs-green/10 px-3 py-2 text-sm font-semibold text-cs-green">{successMessage}</p> : null}{errorMessage ? <p className="mt-3 border border-rarity-covert bg-rarity-covert/10 px-3 py-2 text-sm font-semibold text-rarity-covert">{errorMessage}</p> : null}</> }
function PoopPileIcon() { return <span aria-hidden="true" className="relative block h-12 w-14"><span className="absolute bottom-0 left-1/2 h-6 w-12 -translate-x-1/2 rounded-full bg-[#6b3b1f] shadow-[inset_0_-5px_0_rgb(51_28_15_/_0.55)]" /><span className="absolute bottom-4 left-1/2 h-6 w-10 -translate-x-1/2 rounded-full bg-[#7a4628] shadow-[inset_0_-5px_0_rgb(66_35_18_/_0.5)]" /><span className="absolute bottom-8 left-1/2 h-5 w-7 -translate-x-1/2 rounded-full bg-[#8a5431] shadow-[inset_0_-4px_0_rgb(66_35_18_/_0.42)]" /></span> }
