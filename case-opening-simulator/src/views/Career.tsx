import { getCaseOperatorMaximumBatch, getOperatingCapacity, getScoutCandidateLimit } from '../business/business'
import { getInventoryCapacity } from '../utils/inventoryCapacity'
import { getCareerUpgradeEffect } from '../career/careerUpgrades'
import { Insignia } from '../components/Insignia'
import {
  BadgeCheck,
  BriefcaseBusiness,
  ChevronDown,
  ChevronUp,
  Gem,
  Flag, Award, Crown, Medal, Star, Shield, Trophy, Gamepad2,
  LockKeyhole,
  PackageOpen,
  Repeat2,
  Search,
  TrendingUp,
  WalletCards,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CAREER_RANKS,
  getCareerSnapshot,
  getWorkPayMultiplier,
  getLevelOpeningFunds,
  type CareerSpecializationId,
} from '../career/careerProgress'
import {
  CAREER_UPGRADE_DEFINITIONS,
  getCareerUpgradeCurrentEffect,
  getCareerUpgradeNextEffect,
  getCareerUpgradeStatus,
  type CareerUpgradeDefinition,
  type UpgradeSpecialization,
} from '../career/careerUpgrades'
import { useGame } from '../hooks/useGame'
import { useSessionStorageState } from '../hooks/useSessionStorageState'
import { formatCurrency } from '../utils/format'
import { getPrestigeEligibilityV2 } from '../prestige/prestigeSystem'
import { getNewlyUnlockedUpgradeIds } from '../notifications/notificationSelectors'
import { GlossaryText } from '../components/GlossaryText'

type UpgradeFilter = 'all' | 'available' | 'affordable' | 'locked' | 'purchased' | 'maxed'

const specializationCards: Array<{
  id: UpgradeSpecialization
  label: string
  description: string
  icon: LucideIcon
}> = [
  { id: 'caseOpening', label: 'Case Opening', description: 'Improve the way you open and manage cases.', icon: PackageOpen },
  { id: 'trading', label: 'Trading', description: 'Lower seller fees, manage listings and find deals.', icon: TrendingUp },
  { id: 'collecting', label: 'Collecting', description: 'Make it easier to track and build your skin collection.', icon: Gem },
  { id: 'tradeUps', label: 'Trade-Ups', description: 'Help the Trade-Up Specialist find contracts and set when to ask for approval.', icon: Repeat2 },
  { id: 'business', label: 'Business', description: 'Improve employees, automation and business management.', icon: BriefcaseBusiness },
]

const activityRows: Array<[string, CareerSpecializationId]> = [
  ['Opening', 'caseOpening'],
  ['Trading', 'trading'],
  ['Collecting', 'collecting'],
  ['Trade-Ups', 'tradeUps'],
  ['Work', 'work'],
  ['Business', 'business'],
]

function ProgressBar({ label, value }: { label: string; value: number }) {
  const percentage = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-xs"><span className="text-cs-muted">{label}</span><span className="font-mono text-rarity-special">{percentage}%</span></div>
      <div aria-label={label} aria-valuemax={100} aria-valuemin={0} aria-valuenow={percentage} className="h-2 overflow-hidden border border-cs-border bg-cs-surface" role="progressbar"><div className="h-full bg-rarity-special transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${percentage}%` }} /></div>
    </div>
  )
}

function Metric({ label, value, testId }: { label: string; value: string; testId?: string }) {
  return <div className="min-w-0 border border-cs-border bg-cs-panel px-3 py-2"><p className="font-mono text-[10px] uppercase text-cs-muted">{label}</p><p className="mt-1 break-words text-sm font-semibold text-cs-text" data-testid={testId}>{value}</p></div>
}

function UpgradeCard({ definition, expanded, onExpand }: { definition: CareerUpgradeDefinition; expanded: boolean; onExpand: () => void }) {
  const { dispatch, state } = useGame()
  const status = getCareerUpgradeStatus(definition, { career: state.career, money: state.money, upgrades: state.careerUpgrades })
  const family = CAREER_UPGRADE_DEFINITIONS.filter(d=>d.effectKey===definition.effectKey)
  const purchased = family.reduce((sum,d)=>sum + (state.careerUpgrades.levels[d.id] ?? 0),0)
  const maxLevel = family.reduce((sum,d)=>sum+d.maxLevel,0)
  const bonus = getCareerUpgradeEffect(state.careerUpgrades,definition.effectKey)
  const { employees } = state.business
  // Several upgrades share a limit. Show the total the player can use,
  // including training and previous purchases from the same group.
  function effect(afterPurchase: boolean) {
    if (afterPurchase && status.isMaxLevel) return 'Maximum level reached'
    const extra = afterPurchase ? definition.effectPerLevel : 0
    const total = bonus + extra
    switch (definition.effectKey) {
      case 'inventory.capacity': return (getInventoryCapacity(state) + extra) + ' inventory slots'
      case 'business.salesListingCapacity': return (12 + total) + ' active listings'
      case 'business.scoutCandidates': return (getScoutCandidateLimit(employees.marketScout.trainingLevel) + total) + ' offers per search'
      case 'business.scoutWatchlists': {
        const count = Math.min(14, 1 + employees.marketScout.trainingLevel + total)
        return count === 1 ? '1 watchlist' : count + ' watchlists'
      }
      case 'business.caseOperatorBatch': return (getCaseOperatorMaximumBatch(employees.caseOperator.trainingLevel) + total) + ' per automatic batch'
      case 'business.tradeUpCandidates': return (10 + total) + ' contracts per search'
      case 'business.operatingCapacity': return (getOperatingCapacity(state.business) + total) + ' active employees'
      default: return afterPurchase ? getCareerUpgradeNextEffect(definition, status.level) : getCareerUpgradeCurrentEffect(definition, status.level)
    }
  }
  const canPurchase = !status.isMaxLevel && status.levelMet && status.activityMet && status.prerequisitesMet && status.canAfford
  const lockedReasons = [
    !status.levelMet ? `Career level ${definition.requiredLevel}` : '',
    !status.activityMet ? `${definition.requiredSpecializationXp.toLocaleString()} specialization XP` : '',
    ...status.prerequisiteStatuses.filter((entry) => !entry.met).map((entry) => entry.name),
  ].filter(Boolean)

  return (
    <article className={['min-w-0 border bg-cs-panel', canPurchase ? 'border-rarity-special/60' : purchased > 0 ? 'border-cs-green/50' : 'border-cs-border'].join(' ')} data-upgrade-id={definition.id}>
      <button aria-expanded={expanded} className="flex w-full items-start gap-3 p-3 text-left sm:p-4" onClick={onExpand} type="button">
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center justify-between gap-2"><span className="inline-flex items-center gap-2 font-semibold text-cs-text"><Insignia id={definition.id}/>{definition.name}</span><span className="font-mono text-[10px] uppercase text-cs-muted">Lv {purchased}/{maxLevel}</span></span>
          <span className="mt-1 block text-xs leading-5 text-cs-muted">{definition.description}</span>

          <span className="mt-1 block text-xs font-medium text-rarity-special">{effect(false)}{!status.isMaxLevel && <> → {effect(true)}</>}</span>
        </span>
        {expanded ? <ChevronUp className="mt-1 shrink-0 text-cs-muted" size={16} /> : <ChevronDown className="mt-1 shrink-0 text-cs-muted" size={16} />}
      </button>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cs-border px-3 py-2 text-xs sm:px-4"><span className="text-cs-muted">{status.isMaxLevel ? <BadgeCheck size={18}/> : lockedReasons.length ? <span className="inline-flex items-center gap-1"><LockKeyhole size={13}/>{lockedReasons.join(' · ')}</span> : canPurchase ? formatCurrency(status.cashCost) : 'More cash needed'}</span><button className="min-h-9 border border-rarity-special px-3 font-semibold text-rarity-special disabled:border-cs-border disabled:text-cs-muted" disabled={!canPurchase} onClick={() => dispatch({ type: 'PURCHASE_CAREER_UPGRADE', upgradeId: definition.id, now: Date.now() })} type="button">{status.isMaxLevel ? 'Fully Upgraded' : canPurchase ? 'Buy Upgrade' : formatCurrency(status.cashCost)}</button></div>
      {expanded ? (
        <div className="border-t border-cs-border p-3 sm:p-4">
          <div className="grid gap-2 sm:grid-cols-2"><Metric label="Current effect" value={effect(false)} /><Metric label="After purchase" value={effect(true)} /></div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-cs-border bg-cs-surface p-3">
            <div className="min-w-0 text-xs leading-5 text-cs-muted">
              {lockedReasons.length > 0 ? <p>Requires: {lockedReasons.join(' · ')}</p> : <p>All unlock requirements met.</p>}
              {!status.isMaxLevel ? <p>Cost {formatCurrency(status.cost)}{status.creditUsed > 0 ? ` · ${formatCurrency(status.creditUsed)} transition credit · ${formatCurrency(status.cashCost)} cash` : ''}</p> : <p>Every available level is active.</p>}
            </div>
          </div>
        </div>
      ) : null}
    </article>
  )
}

export function Career() {
  const { dispatch, state } = useGame()
  const [params, setParams] = useSearchParams()
  const requestedUpgrade = params.get('upgrade')
  const requestedDefinition = CAREER_UPGRADE_DEFINITIONS.find((entry) => entry.id === requestedUpgrade)
  const [storedSpecialization, setSpecialization] = useSessionStorageState<UpgradeSpecialization>('career:specialization', 'caseOpening')
  const specialization = CAREER_UPGRADE_DEFINITIONS.find(d => d.effectKey === requestedDefinition?.effectKey)?.specialization ?? storedSpecialization
  const [filter, setFilter] = useSessionStorageState<UpgradeFilter>('career:filter', 'all')
  const [search, setSearch] = useSessionStorageState('career:search', '')
  const [expandedId, setExpandedId] = useState<string>()
  useEffect(() => {
    if (!requestedDefinition) return
    const timer = window.setTimeout(() => document.querySelector(`[data-upgrade-id="${requestedDefinition.id}"]`)?.scrollIntoView({ block: 'center' }), 50)
    return () => window.clearTimeout(timer)
  }, [requestedDefinition])
  const snapshot = getCareerSnapshot(state.career)
  const nextBonus = snapshot.level < 3 ? 3 : (Math.floor(snapshot.level / 5) + 1) * 5
  const rankRecord = [...state.career.rankHistory].reverse().find((entry) => entry.rankId === snapshot.rank.id)
  const selectedSpecialization = specializationCards.find((entry) => entry.id === specialization) ?? specializationCards[0]
  const prestigeEligibility = getPrestigeEligibilityV2(state)
  useEffect(() => {
    const unlocked = getNewlyUnlockedUpgradeIds(state)
    if (unlocked.length > 0) {
      dispatch({ type: 'UPDATE_NOTIFICATION_STATE', notifications: { acknowledgedUpgradeIds: Array.from(new Set([...state.ui.notifications.acknowledgedUpgradeIds, ...unlocked])) } })
    }
  }, [dispatch, state])
  const statusById = useMemo(() => new Map(CAREER_UPGRADE_DEFINITIONS.map((definition) => [definition.id, getCareerUpgradeStatus(definition, { career: state.career, money: state.money, upgrades: state.careerUpgrades })])), [state.career, state.careerUpgrades, state.money])
  // One decision per benefit. Retain the component ranks and purchase
  // timestamps so old investments still apply exactly once, including reset.
  const shop = useMemo(()=>{
    const groups = new Map<string,CareerUpgradeDefinition[]>()
    for (const d of CAREER_UPGRADE_DEFINITIONS) {
      if(d.effectKey==='opening.animationSpeed')continue
      groups.set(d.effectKey,[...(groups.get(d.effectKey)??[]),d])
    }
    function rank(d:CareerUpgradeDefinition) {
      const s=statusById.get(d.id)!
      return (s.isMaxLevel?1e9:!s.levelMet||!s.activityMet||!s.prerequisitesMet?1e8:0)+s.cost/d.effectPerLevel
    }
    return [...groups.values()].map(group=>{
      const first=group[0]
      const next=group.find(d=>d.id===requestedUpgrade)??group.slice().sort((a,b)=>rank(a)-rank(b))[0]
      return { ...next, name: first.name, specialization: first.specialization, group: first.group,
        owned: group.some(d => statusById.get(d.id)!.level > 0) }
    })
  },[statusById,requestedUpgrade])
  const availableUpgradeCount = shop.filter(d=>{
    const s=statusById.get(d.id)!
    return !s.isMaxLevel && s.levelMet && s.activityMet && s.prerequisitesMet && s.canAfford
  }).length

  const visibleDefinitions = useMemo(() => {
    const query = search.trim().toLowerCase()
    return shop
      .filter((definition) => definition.specialization === specialization)
      .filter((definition) => definition.id === requestedUpgrade || !query || `${definition.name} ${definition.description} ${definition.group}`.toLowerCase().includes(query))
      .filter((definition) => {
        if (definition.id === requestedUpgrade) return true
        const status = statusById.get(definition.id)!
        if (filter === 'available') return !status.isMaxLevel && status.levelMet && status.activityMet && status.prerequisitesMet
        if (filter === 'affordable') return !status.isMaxLevel && status.levelMet && status.activityMet && status.prerequisitesMet && status.canAfford
        if (filter === 'locked') return !status.levelMet || !status.activityMet || !status.prerequisitesMet
        if (filter === 'purchased') return definition.owned
        if (filter === 'maxed') return status.isMaxLevel
        return true
      })
      .sort((left, right) => {
        const leftStatus = statusById.get(left.id)!
        const rightStatus = statusById.get(right.id)!
        const leftAvailable = !leftStatus.isMaxLevel && leftStatus.levelMet && leftStatus.activityMet && leftStatus.prerequisitesMet && leftStatus.canAfford ? 0 : 1
        const rightAvailable = !rightStatus.isMaxLevel && rightStatus.levelMet && rightStatus.activityMet && rightStatus.prerequisitesMet && rightStatus.canAfford ? 0 : 1
        return leftAvailable - rightAvailable || left.requiredLevel - right.requiredLevel || left.name.localeCompare(right.name)
      })
  }, [filter, requestedUpgrade, search, specialization, statusById, shop])

  const grouped = useMemo(() => {
    const groups = new Map<string, CareerUpgradeDefinition[]>()
    visibleDefinitions.forEach((definition) => groups.set(definition.group, [...(groups.get(definition.group) ?? []), definition]))
    return [...groups.entries()]
  }, [visibleDefinitions])

  return (
    <section className="w-full space-y-3">
      <header className="border-l-4 border-rarity-special bg-cs-surface p-4 sm:p-5" data-guide-target="career-progress">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="mt-1 text-2xl font-bold text-cs-text sm:text-3xl">Career &amp; Upgrades</h1><Link className="text-sm text-rarity-special" to="/settings">Set reveal speed for free →</Link><details className="mt-2 text-sm text-cs-muted"><summary className="cursor-pointer text-cs-text">How It Works</summary><p className="mt-1"><GlossaryText parts={['Play to gain ', { term: 'careerXp', label: 'XP' }, ', choose a ', { term: 'specialization', label: 'path' }, ', then buy the upgrades you want.']} /></p></details></div><Link className="inline-flex min-h-9 items-center border border-cs-border px-3 text-xs text-cs-muted" to="/progress">Achievements &amp; Stats</Link></div>
        <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(15rem,.8fr)]">
          <div className="min-w-0" data-testid="career-xp"><div className="flex flex-wrap items-end gap-x-3 gap-y-1"><span className="rank-medal" data-testid="career-level">{snapshot.level}</span><div><p className="text-sm font-semibold" data-testid="career-rank">{snapshot.rank.name}</p><p className="text-xs text-cs-muted">{snapshot.currentRunXp.toLocaleString()} current-run XP · {snapshot.xpForNextLevel.toLocaleString()} to next level</p></div></div><div className="mt-3"><ProgressBar label={snapshot.level >= 100 ? 'Career level complete' : `Progress to level ${snapshot.level + 1}`} value={snapshot.levelProgress} /></div></div>
          <div className="min-w-0 border-l border-cs-border pl-3 text-xs"><p className="font-mono uppercase text-cs-muted">Next rank</p><p className="mt-1 font-semibold text-cs-text">{snapshot.nextRank?.name ?? 'CS2 Trading Legend'}</p><p className="mt-1 text-cs-muted">{snapshot.nextRank ? `Reach level ${snapshot.nextRank.minimumLevel}` : `Highest rank reached ${rankRecord ? `on ${new Date(rankRecord.earnedAt).toLocaleDateString()}` : ''}`}</p><p className="mt-3 text-cs-green">{availableUpgradeCount} upgrades affordable now</p><p className="mt-1 text-cs-muted">{prestigeEligibility.canPrestige ? 'Prestige is ready to review' : prestigeEligibility.reasons[0] ?? 'Review Prestige for future goals'}</p></div>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-cs-border pt-3 text-xs text-cs-muted"><Link to="/work">Work pays <strong className="text-cs-green">{getWorkPayMultiplier(state.career).toFixed(2)}×</strong> base pay</Link>{nextBonus <= 100 && <span>Level {nextBonus} earns <strong className="text-rarity-special">{formatCurrency(getLevelOpeningFunds(nextBonus))}</strong> toward cases or capsules · $20 fund limit</span>}</div>
        {state.careerUpgrades.migration.transitionCredit > 0 ? <p className="mt-3 text-xs text-cs-muted">Legacy transition credit: {formatCurrency(state.careerUpgrades.migration.transitionCredit)}</p> : null}
      </header>

      <section className="border border-cs-border bg-cs-surface p-3 sm:p-4" aria-labelledby="specializations-title">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="mt-1 text-xl font-semibold text-cs-text" id="specializations-title">Specializations</h2></div><p className="text-xs text-cs-muted">{shop.length} upgrades · Mix any paths</p></div>
        <div className="content-card-grid mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-5" role="tablist" aria-label="Career specializations">
          {specializationCards.map((entry) => { const Icon = entry.icon; const path = shop.filter(d => d.specialization === entry.id); const active = entry.id === specialization; return <button aria-selected={active} className={['min-w-0 border p-3 text-left', active ? 'border-rarity-special bg-rarity-special/10' : 'border-cs-border bg-cs-panel hover:border-cs-muted'].join(' ')} key={entry.id} onClick={() => { setSpecialization(entry.id); setExpandedId(undefined); if (requestedUpgrade) setParams({}) }} role="tab" title={entry.description} type="button"><span className="flex items-center gap-2"><Icon className={active ? 'text-rarity-special' : 'text-cs-muted'} size={18} /><span className="font-semibold text-cs-text">{entry.label}</span></span><span className="mt-2 font-mono text-[10px] uppercase text-cs-muted">{path.filter(d => d.owned).length} / {path.length} owned</span></button> })}
        </div>
      </section>

      <section className="border border-cs-border bg-cs-surface p-3 sm:p-4" aria-labelledby="upgrade-explorer-title">
        {requestedUpgrade && !CAREER_UPGRADE_DEFINITIONS.some((entry) => entry.id === requestedUpgrade) ? <p className="mb-3 border border-cs-border p-3 text-sm text-cs-muted">This update is no longer available.</p> : null}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><p className="font-mono text-xs uppercase text-rarity-special">{selectedSpecialization.label}</p><h2 className="mt-1 text-2xl font-semibold text-cs-text" id="upgrade-explorer-title">Upgrades</h2></div><label className="min-w-0 lg:w-72"><span className="mb-1 block text-xs font-semibold text-cs-text">Search Upgrades</span><span className="flex min-h-10 items-center gap-2 border border-cs-border bg-cs-panel px-3"><Search className="shrink-0 text-cs-muted" size={16} /><input className="min-w-0 flex-1 bg-transparent text-sm text-cs-text outline-none" onChange={(event) => setSearch(event.target.value)} placeholder="Search this branch" value={search} /></span></label></div>
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Upgrade filters">{(['available', 'affordable', 'purchased', 'locked', 'all'] as UpgradeFilter[]).map((entry) => <button className={['min-h-9 border px-3 text-xs capitalize', filter === entry ? 'border-rarity-special bg-rarity-special/10 text-rarity-special' : 'border-cs-border text-cs-muted'].join(' ')} key={entry} onClick={() => setFilter(entry)} type="button">{entry === 'purchased' ? 'Owned' : entry}</button>)}</div>
        {grouped.length > 0 ? <div className="upgrade-groups">{grouped.map(([group, definitions]) => <section key={group}><h3 className="flex items-center gap-2 font-semibold text-cs-text">{group}</h3><div className="content-card-grid mt-2 grid gap-2">{definitions.map((definition) => <UpgradeCard definition={definition} expanded={(expandedId ?? requestedUpgrade) === definition.id} key={definition.id} onExpand={() => setExpandedId((current) => current === definition.id ? undefined : definition.id)} />)}</div></section>)}</div> : <div className="mt-5 border border-cs-border bg-cs-panel p-6 text-center text-sm text-cs-muted">No upgrades match this filter.</div>}
      </section>

      <details className="border border-cs-border bg-cs-surface p-4"><summary className="cursor-pointer font-semibold text-cs-text">More Career details</summary><div className="mt-4 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,.45fr)]">
        <section className="border border-cs-border bg-cs-surface p-4 sm:p-6" aria-labelledby="activity-title"><div className="flex items-center gap-2"><WalletCards className="text-cs-green" size={19} /><h2 className="font-semibold text-cs-text" id="activity-title">Career activity</h2></div><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{activityRows.map(([label, id]) => {const Icon=specializationCards.find(card=>card.id===id)?.icon??Gamepad2; return <div key={id} className="flex items-center gap-2"><Icon size={18} className="text-rarity-industrial"/><Metric label={`${label} XP`} value={(state.career.specializations[id]?.currentRunXp ?? 0).toLocaleString()} /></div>})}</div></section>
        <section className="border border-cs-border bg-cs-surface p-4 sm:p-6" aria-labelledby="milestones-title"><div className="flex items-center gap-2"><Flag className="text-rarity-special" size={18} /><h2 className="font-semibold text-cs-text" id="milestones-title">Recent milestones</h2></div>{state.career.recentMilestones.length > 0 ? <ol className="mt-3 space-y-2">{state.career.recentMilestones.slice(0, 5).map((milestone) => <li className="border-l-2 border-cs-border pl-3" key={milestone.id}><p className="text-sm font-medium text-cs-text">{milestone.title}</p><p className="mt-1 text-xs leading-5 text-cs-muted">{milestone.description}</p></li>)}</ol> : <p className="mt-3 border border-cs-border bg-cs-panel p-3 text-sm text-cs-muted">Complete a paid opening, Work job, trade, contract, discovery, or Business operation to begin your log.</p>}</section>
      </div>

      {state.careerUpgrades.migration.note ? <aside className="border border-rarity-special/40 bg-rarity-special/5 px-4 py-3 text-xs leading-5 text-cs-muted"><span className="font-semibold text-rarity-special">Legacy transition:</span> {state.careerUpgrades.migration.note}</aside> : null}
      <section className="mt-4 border border-cs-border bg-cs-surface p-4" aria-labelledby="rank-path-title"><h2 className="font-semibold text-cs-text" id="rank-path-title">Career rank path</h2><div className="content-card-grid mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-6">{CAREER_RANKS.map((rank,index) => { const RankIcon=[Shield,Star,Medal,Award,Trophy,Crown][Math.min(5,Math.floor(index*6/CAREER_RANKS.length))]; const reached = snapshot.level >= rank.minimumLevel; return <div className={['min-w-0 border p-3', reached ? 'border-rarity-special/50 bg-rarity-special/5' : 'border-cs-border bg-cs-panel'].join(' ')} key={rank.id}><RankIcon size={22} className={reached?"mb-2 text-rarity-special":"mb-2 text-cs-muted"}/><p className={['font-mono text-[10px] uppercase', reached ? 'text-rarity-special' : 'text-cs-muted'].join(' ')}>Level {rank.minimumLevel}</p><p className="mt-1 text-sm font-semibold text-cs-text">{rank.name}</p></div> })}</div></section></details>
    </section>
  )
}
