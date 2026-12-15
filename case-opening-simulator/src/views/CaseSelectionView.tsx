import { priceHistoryForSkin } from '../market/marketSimulation'
import { careerLicensePrice } from '../career/careerUpgrades'
import type { ChartData, ChartOptions } from 'chart.js'
import { BadgeCheck, History, Lock, Star } from 'lucide-react'
import { memo, type TouchEvent, useCallback, useMemo, useRef, useState } from 'react'
import { AssetImage } from '../components/AssetImage'
import { CaseOpenControls, type CaseOpenOptions } from '../components/CaseOpenControls'
import { PriceChart } from '../components/PriceChart'
import { DeferredPieChart } from '../components/DeferredChart'
import { TrackedQuestWidget } from '../components/TrackedQuestWidget'
import { getCaseLicenseCost, requiresCaseLicense } from '../data/casePricing'
import { SKIN_DEFINITIONS } from '../data/skins'
import type { GameState } from '../data/gameState'
import { CaseStatus, Rarity, type CaseDefinition, type SkinBase } from '../data/models'
import { getSkinRarityColor } from '../data/rarities'
import { useGame } from '../hooks/useGame'
import { useSessionStorageState } from '../hooks/useSessionStorageState'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AutoSellControl } from '../components/AutoSellControl'
import { getOpeningCreditQuote } from '../rewards/dailyRewards'
import {
  canOpenCaseFromSelection,
  filterCases,
  getBestPossibleDrop,
  getCaseStatusLabel,
  getRarityTextClass,
  getUnlockProgressLabel,
  sortCases,
  type CaseFilter,
  type CaseSort,
} from '../utils/caseSelection'
import { calculateCaseStats, type CaseRarityStat } from '../utils/caseStats'
import { formatCurrency } from '../utils/format'
import { getRarityLabel, getSkinRarityLabel } from '../utils/itemLabels'
import { getCareerMultiOpenBatch, getCareerUpgradeLevel } from '../career/careerUpgrades'

const skinsById = new Map(SKIN_DEFINITIONS.map((skin) => [skin.id, skin]))

const filterOptions: { label: string; value: CaseFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Unlocked', value: 'unlocked' },
  { label: 'Locked', value: 'locked' },
  { label: 'Retired', value: 'retired' },
]

const sortOptions: { label: string; value: CaseSort }[] = [
  { label: 'Cost', value: 'cost' },
  { label: 'Name', value: 'name' },
  { label: 'Unlock Progress', value: 'unlockProgress' },
]

const rarityChartColors: Record<Rarity, string> = {
  [Rarity.Consumer]: '#9ca3af',
  [Rarity.Industrial]: '#5e98d9',
  [Rarity.MilSpec]: '#4b69ff',
  [Rarity.Restricted]: '#8847ff',
  [Rarity.Classified]: '#d32ce6',
  [Rarity.Covert]: '#eb4b4b',
  [Rarity.SpecialItem]: '#ffd700',
  [Rarity.Contraband]: '#e4ae39',
}

type CaseDetailTab = 'overview' | 'stats'

function formatDate(value: number | undefined) {
  if (!value) {
    return 'Unknown'
  }

  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatOddsLine(probability: number) {
  if (probability <= 0) {
    return '0.000% / impossible'
  }

  return `${probability.toFixed(3)}% / 1 in ${Math.round(100 / probability).toLocaleString()}`
}

function getCaseBadgeClass(caseDef: CaseDefinition, state: GameState) {
  if (canOpenCaseFromSelection(caseDef, state)) {
    return 'border-cs-green bg-cs-green/10 text-cs-green'
  }

  if (caseDef.status === CaseStatus.Retired) {
    return 'border-cs-amber bg-cs-amber/10 text-cs-amber'
  }

  if (requiresCaseLicense(caseDef)) {
    return 'border-cs-amber/70 bg-cs-amber/10 text-cs-amber'
  }

  return 'border-cs-border text-cs-muted'
}

function getBestDropLabel(skin: SkinBase | undefined) {
  if (!skin) {
    return 'Unknown'
  }

  return `${skin.weapon} | ${skin.finish}`
}

const CaseCard = memo(function CaseCard({
  bestDrop,
  badgeClass,
  canOpen,
  caseCost,
  caseId,
  caseImage,
  caseName,
  missing,
  licenseCost,
  isFavorite,
  isSelected,
  isStarter,
  onSelect,
  statusLabel,
  unlockLabel,
}: {
  bestDrop: SkinBase | undefined
  badgeClass: string
  canOpen: boolean
  caseCost: number
  caseId: string
  caseImage: string
  caseName: string
  missing: number
  licenseCost?: number
  isFavorite: boolean
  isSelected: boolean
  isStarter: boolean
  onSelect: (caseId: string) => void
  statusLabel: string
  unlockLabel: string
}) {
  return (
    <button
      data-case-selected={isSelected ? 'true' : 'false'}
      data-layout-card="true"
      data-onboarding-target={isStarter ? 'starter-case' : undefined}
      data-testid="case-card"
      className={[
        'group flex h-full min-h-[13.5rem] min-w-0 flex-col border bg-cs-panel p-2.5 text-left outline-none transition-colors hover:bg-cs-panelMuted focus-visible:ring-2 focus-visible:ring-rarity-special sm:min-h-[15rem] sm:p-3',
        isSelected ? 'border-rarity-special ring-2 ring-rarity-special' : 'border-cs-border',
      ].join(' ')}
      onClick={() => onSelect(caseId)}
      type="button"
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <span className={`max-w-full border px-2 py-1 text-center font-mono text-[10px] uppercase leading-4 ${badgeClass}`}>
          {statusLabel}
        </span>
        <span className="inline-flex min-w-0 flex-col items-end gap-1 break-words text-right font-mono text-xs text-cs-muted">
          <span className="inline-flex max-w-full flex-wrap items-center justify-end gap-2">
          {isFavorite ? <Star aria-hidden="true" fill="currentColor" size={14} className="text-rarity-special" /> : null}
          {formatCurrency(caseCost)}
          </span>
          {!canOpen && licenseCost !== undefined ? (
            <span className="inline-flex items-center gap-1 text-cs-amber">
              <Lock size={12} />
              {formatCurrency(licenseCost)}
            </span>
          ) : null}
        </span>
      </div>

      <div className="mt-2 grid h-16 place-items-center border border-cs-border bg-cs-surface sm:h-20">
        <AssetImage alt="" className="h-14 w-14 object-contain sm:h-16 sm:w-16" draggable={false} src={caseImage} />
      </div>

      <div className="mt-3 min-w-0">
        <h3 className="break-words text-base font-semibold leading-5 text-cs-text">{caseName}</h3>
        <p className="mt-1 break-words text-xs text-cs-muted">{unlockLabel}</p>
        <p className="mt-1 text-xs font-semibold text-rarity-industrial">Collection Book · {missing} undiscovered</p>
      </div>

      <dl className="mt-3 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 text-xs">
        <div className="min-w-0 border border-cs-border bg-cs-surface px-2 py-1.5">
          <dt className="font-mono text-[10px] uppercase text-cs-muted">Open Cost</dt>
          <dd className="mt-1 break-words font-semibold text-cs-text">{formatCurrency(caseCost)}</dd>
        </div>
        <div className="min-w-0 border border-cs-border bg-cs-surface px-2 py-1.5">
          <dt className="font-mono text-[10px] uppercase text-cs-muted">Best Drop</dt>
          <dd
            className="mt-1 break-words font-semibold"
            style={bestDrop ? { color: getSkinRarityColor(bestDrop) } : undefined}
          >
            {bestDrop ? getSkinRarityLabel(bestDrop) : 'Unknown'}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex items-center gap-2 border border-cs-border bg-cs-surface p-2">
        <AssetImage alt="" className="h-10 w-10 object-contain" src={bestDrop?.image} />
        <div className="min-w-0">
          <p className="break-words text-xs font-semibold text-cs-text">{getBestDropLabel(bestDrop)}</p>
          <p className="mt-1 font-mono text-[10px] uppercase text-cs-muted">Preview</p>
        </div>
      </div>
    </button>
  )
})

function RarityDistributionChart({ rarityStats }: { rarityStats: CaseRarityStat[] }) {
  const data = useMemo<ChartData<'pie'>>(
    () => ({
      labels: rarityStats.map((stat) => getRarityLabel(stat.rarity)),
      datasets: [
        {
          backgroundColor: rarityStats.map((stat) => rarityChartColors[stat.rarity]),
          borderColor: '#080b10',
          borderWidth: 2,
          data: rarityStats.map((stat) => stat.probability),
        },
      ],
    }),
    [rarityStats],
  )
  const options = useMemo<ChartOptions<'pie'>>(
    () => ({
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: '#d7e0ec',
            boxWidth: 10,
            font: { size: 10 },
          },
          position: 'bottom',
        },
        tooltip: {
          callbacks: {
            label: (context) => `${context.label}: ${Number(context.parsed).toFixed(3)}%`,
          },
        },
      },
      responsive: true,
    }),
    [],
  )

  return (
    <div className="border border-cs-border bg-cs-surface p-3">
      <h4 className="text-sm font-semibold text-cs-text">Rarity Distribution</h4>
      <div className="mt-3 h-56">
        <DeferredPieChart aria-label="Rarity distribution chart" data={data} options={options} />
      </div>
    </div>
  )
}

function LiveRarityOddsList({ rarityStats }: { rarityStats: CaseRarityStat[] }) {
  return (
    <div className="border border-cs-border bg-cs-surface p-3">
      <h4 className="text-sm font-semibold text-cs-text">Live Case Odds</h4>
      <p className="mt-1 text-xs text-cs-muted">
        These odds come from this case's active drop table after game balancing, so they match actual openings.
      </p>
      <div className="mt-3 space-y-2">
        {rarityStats.map((odd) => (
          <div key={odd.rarity}>
            <div className="flex justify-between gap-3 text-xs">
              <span className={getRarityTextClass(odd.rarity)}>{getRarityLabel(odd.rarity)}</span>
              <span className="font-mono text-cs-muted">{formatOddsLine(odd.probability)}</span>
            </div>
            <div className="mt-1 h-2 border border-cs-border bg-cs-panel">
              <div className="h-full bg-rarity-special" style={{ width: `${Math.min(100, odd.probability)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function StatValue({
  label,
  tone = 'default',
  value,
}: {
  label: string
  tone?: 'default' | 'green' | 'red'
  value: string
}) {
  const valueClass =
    tone === 'green' ? 'text-cs-green' : tone === 'red' ? 'text-rarity-covert' : 'text-cs-text'

  return (
    <div className="border border-cs-border bg-cs-panel px-3 py-2">
      <p className="font-mono text-[10px] uppercase text-cs-muted">{label}</p>
      <p className={`mt-1 font-mono font-semibold ${valueClass}`}>{value}</p>
    </div>
  )
}

function CaseStatsSection({
  caseDef,
  caseStats,
  marketSimulationEnabled,
  marketHistory,
}: {
  caseDef: CaseDefinition
  caseStats: ReturnType<typeof calculateCaseStats>
  marketSimulationEnabled: boolean
  marketHistory: GameState['marketHistory']
}) {
  return (
    <div className="mt-5 grid gap-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatValue label="Open Cost" value={formatCurrency(caseDef.cost)} />
        <StatValue label="Skins Listed" value={caseStats.dropRows.length.toLocaleString()} />
        <StatValue label="Rarity Tiers" value={caseStats.rarityStats.length.toString()} />
      </div>

      <div className="grid gap-3 2xl:grid-cols-2">
        <RarityDistributionChart rarityStats={caseStats.rarityStats} />
        <LiveRarityOddsList rarityStats={caseStats.rarityStats} />
      </div>

      {marketSimulationEnabled && caseStats.bestDrop ? (
        <PriceChart
          accentColor={rarityChartColors[caseStats.bestDrop.skin.rarity]}
          history={marketHistory}
          initialScale="7d"
          skinId={caseStats.bestDrop.skin.id}
          title="Best Drop Price History"
        />
      ) : null}

      {caseStats.bestDrop ? (
        <div className="flex items-center gap-3 border border-cs-border bg-cs-surface p-3">
          <AssetImage alt="" className="h-16 w-16 object-contain" src={caseStats.bestDrop.skin.image} />
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase text-cs-muted">Highest Value Drop</p>
            <p className="truncate font-semibold text-cs-text">
              {caseStats.bestDrop.skin.weapon} | {caseStats.bestDrop.skin.finish}
            </p>
            <p className="mt-1 text-sm text-cs-green">{formatCurrency(caseStats.bestDrop.marketValue)}</p>
          </div>
        </div>
      ) : null}

      <div className="border border-cs-border bg-cs-surface p-3">
        <h4 className="text-sm font-semibold text-cs-text">Case Contents</h4>
        <div className="mt-3 max-h-96 overflow-auto">
          <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-cs-panel text-cs-muted">
              <tr>
                <th className="border border-cs-border px-2 py-2 font-mono text-[10px] uppercase">Skin</th>
                <th className="border border-cs-border px-2 py-2 font-mono text-[10px] uppercase">Rarity</th>
                <th className="border border-cs-border px-2 py-2 font-mono text-[10px] uppercase">Market</th>
              </tr>
            </thead>
            <tbody>
              {caseStats.dropRows.map((row) => {
                const skin = skinsById.get(row.skinId)
                const rarityColor = skin ? getSkinRarityColor(skin) : undefined

                return (
                  <tr key={row.skinId} className="odd:bg-cs-panel/60">
                    <td className="border border-cs-border px-2 py-2 text-cs-text">
                      {row.weapon} | {row.finish}
                    </td>
                    <td
                      className={`border border-cs-border px-2 py-2 ${skin ? '' : getRarityTextClass(row.rarity)}`}
                      style={rarityColor ? { color: rarityColor } : undefined}
                    >
                      {skin ? getSkinRarityLabel(skin) : getRarityLabel(row.rarity)}
                    </td>
                    <td className="border border-cs-border px-2 py-2 font-mono text-cs-green">
                      {formatCurrency(row.marketValue)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function shouldIgnoreTabSwipe(target: EventTarget | null) {
  if (!(target instanceof Element)) {
    return true
  }

  return Boolean(target.closest('button, a, input, select, textarea'))
}

function CaseDetailPanel({
  bestDrop,
  caseDef,
  canOpen,
  isFavorite,
  onOpen,
  onPurchaseLicense,
  onToggleFavorite,
  state,
}: {
  bestDrop: SkinBase | undefined
  caseDef: CaseDefinition
  canOpen: boolean
  isFavorite: boolean
  onOpen: (quantity: number, options: CaseOpenOptions) => void
  onPurchaseLicense: (caseId: string) => void
  onToggleFavorite: (caseId: string) => void
  state: GameState
}) {
  const navigate = useNavigate()
  const touchStartRef = useRef<{ x: number; y: number } | undefined>(undefined)
  const [activeTab, setActiveTab] = useState<CaseDetailTab>('overview')
  const [pendingLicenseOpen, setPendingLicenseOpen] = useState<
    { options: CaseOpenOptions; quantity: number } | undefined
  >()
  const [awaitingLicense, setAwaitingLicense] = useState<{ options: CaseOpenOptions; quantity: number }>()
  const caseStats = useMemo(
    () => calculateCaseStats(caseDef, state.marketValues, SKIN_DEFINITIONS),
    [caseDef, state.marketValues],
  )
  const needsLicense = !canOpen && requiresCaseLicense(caseDef)
  const licenseCost = careerLicensePrice(getCaseLicenseCost(caseDef), state.careerUpgrades)
  const canAffordLicense = state.money >= licenseCost
  const showLicenseSuccess = Boolean(awaitingLicense && canOpen)

  function handleOpenFromControls(quantity: number, options: CaseOpenOptions) {
    if (needsLicense) {
      setPendingLicenseOpen({ quantity, options })
      return
    }

    onOpen(quantity, options)
  }

  function handleConfirmLicensePurchase() {
    if (!canAffordLicense) {
      return
    }

    setAwaitingLicense(pendingLicenseOpen ?? { quantity: 1, options: { skipAnimations: false } })
    onPurchaseLicense(caseDef.id)
    setPendingLicenseOpen(undefined)
  }

  function handlePanelTouchStart(event: TouchEvent<HTMLElement>) {
    if (event.touches.length !== 1 || shouldIgnoreTabSwipe(event.target)) {
      touchStartRef.current = undefined
      return
    }

    const touch = event.touches[0]

    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }

  function handlePanelTouchEnd(event: TouchEvent<HTMLElement>) {
    const start = touchStartRef.current

    touchStartRef.current = undefined

    if (!start || shouldIgnoreTabSwipe(event.target)) {
      return
    }

    const touch = event.changedTouches[0]
    const deltaX = touch.clientX - start.x
    const deltaY = touch.clientY - start.y

    if (Math.abs(deltaX) < 72 || Math.abs(deltaY) > 64 || Math.abs(deltaY) > Math.abs(deltaX) * 0.75) {
      return
    }

    setActiveTab(deltaX < 0 ? 'stats' : 'overview')
  }

  return (
    <aside id="case-quote" tabIndex={-1}
      className="scroll-mt-24 max-xl:order-first min-h-0 min-w-0 border border-rarity-special bg-cs-panel p-3 shadow-glow sm:p-4 xl:overflow-y-auto xl:overscroll-contain"
      data-swipe-ignore="true"
      onTouchEnd={handlePanelTouchEnd}
      onTouchStart={handlePanelTouchStart}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase text-rarity-special">Selected Case</p>
      <h3 className="mt-1 text-xl font-semibold text-cs-text">{caseDef.name}</h3>
          <button type="button" className="mt-1 min-h-10 text-sm text-cs-muted underline xl:hidden" onClick={() => document.querySelector<HTMLElement>('[data-case-selected="true"]')?.scrollIntoView({block:'center'})}>Back to selected card</button>
          <p className="mt-2 text-sm text-cs-muted max-xl:hidden">{getCaseStatusLabel(caseDef, state)}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <button
            aria-label={isFavorite ? 'Remove case favorite' : 'Add case favorite'}
            className={[
              'inline-flex min-h-10 items-center gap-2 border px-2 py-1 font-mono text-[10px] uppercase transition-colors',
              isFavorite
                ? 'border-rarity-special bg-rarity-special/10 text-rarity-special'
                : 'border-cs-border text-cs-muted hover:text-rarity-special',
            ].join(' ')}
            onClick={() => onToggleFavorite(caseDef.id)}
            type="button"
          >
            <Star fill={isFavorite ? 'currentColor' : 'none'} size={14} />
            Favorite
          </button>
          {caseDef.status === CaseStatus.Retired ? (
            <span className="border border-cs-amber bg-cs-amber/10 px-2 py-1 font-mono text-[10px] uppercase text-cs-amber">
              Retired
            </span>
          ) : null}
        </div>
      </div>

      {needsLicense ? (
        <div className="mt-4 border border-cs-amber/70 bg-cs-amber/10 p-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase text-cs-amber">Case License</p>
              <p className="mt-1 text-sm text-cs-muted">
                Buy access for {formatCurrency(licenseCost)}
              </p>
            </div>
            <button
              className="inline-flex min-h-11 items-center justify-center gap-2 border border-cs-amber px-3 py-2 text-sm font-semibold text-cs-amber transition-colors hover:bg-cs-amber/10 disabled:cursor-not-allowed disabled:border-cs-border disabled:text-cs-muted disabled:opacity-60"
              disabled={!canAffordLicense}
              onClick={() => setPendingLicenseOpen({ quantity: 1, options: { skipAnimations: false } })}
              title={!canAffordLicense ? `Need ${formatCurrency(licenseCost)}` : undefined}
              type="button"
            >
              <Lock size={16} />
              Buy License
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-4" data-onboarding-target="open-case-controls">
        <CaseOpenControls
          canOpen={canOpen}
          caseDef={caseDef}
          maxQuantity={getCareerMultiOpenBatch(state.careerUpgrades)}
          quickOpeningLevel={getCareerUpgradeLevel(state.careerUpgrades, 'case-opening.presentation-drive')}
          money={state.money}
          openingCredits={state.dailyRewards.openingCredits}
          onOpen={handleOpenFromControls}
          requiresLicense={needsLicense}
        />
      </div>
      <div className="mt-3"><AutoSellControl onRules={() => navigate('/auto-sell')} /></div>

      <div className="mt-4 grid grid-cols-2 border border-cs-border bg-cs-surface p-1" role="tablist">
        {[
          { label: 'Overview', value: 'overview' as const },
          { label: 'Stats', value: 'stats' as const },
        ].map((tab) => (
          <button
            aria-selected={activeTab === tab.value}
            className={[
              'min-h-11 px-3 py-2 text-sm font-semibold transition-colors',
              activeTab === tab.value
                ? 'bg-rarity-special/10 text-rarity-special'
                : 'text-cs-muted hover:text-cs-text',
            ].join(' ')}
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            role="tab"
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' ? (
        <div className="mt-5 grid gap-3">
          <div className="flex items-center gap-3 border border-cs-border bg-cs-surface p-3">
            <AssetImage alt="" className="h-16 w-16 object-contain" src={bestDrop?.image} />
            <div className="min-w-0">
              <p className="text-sm text-cs-muted">Best possible drop</p>
              <p className="truncate font-semibold text-cs-text">{getBestDropLabel(bestDrop)}</p>
              {bestDrop ? (
                <p className="mt-1 font-mono text-xs uppercase" style={{ color: getSkinRarityColor(bestDrop) }}>
                  {getSkinRarityLabel(bestDrop)}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <StatValue label="Open Cost" value={formatCurrency(caseDef.cost)} />
            <StatValue
              label="License"
              value={requiresCaseLicense(caseDef) ? formatCurrency(licenseCost) : 'Included'}
            />
          </div>

          <div className="border border-cs-border bg-cs-surface p-3">
            <div className="flex items-center gap-2">
              <History size={16} className="text-rarity-industrial" />
              <h4 className="text-sm font-semibold text-cs-text">History</h4>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="font-mono text-[10px] uppercase text-cs-muted">Release</dt>
                <dd className="mt-1 text-cs-text">{formatDate(caseDef.releaseDate)}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-cs-muted">Retirement</dt>
                <dd className="mt-1 text-cs-text">{formatDate(caseDef.retirement?.date)}</dd>
              </div>
            </dl>
          </div>

          <LiveRarityOddsList rarityStats={caseStats.rarityStats} />

          <div className="border border-cs-border bg-cs-surface p-3">
            <h4 className="text-sm font-semibold text-cs-text">Case Contents</h4>
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
              {caseStats.dropRows.map((drop) => {
                const skin = skinsById.get(drop.skinId)
                const rarityColor = skin ? getSkinRarityColor(skin) : undefined

                return (
                  <div
                    className="flex items-center justify-between gap-3 border border-cs-border bg-cs-panel px-2 py-2 text-sm"
                    key={drop.skinId}
                  >
                    <span className="min-w-0 truncate text-cs-text">
                      {skin ? `${skin.weapon} | ${skin.finish}` : drop.skinId}
                    </span>
                    <span
                      className={['shrink-0 font-mono text-xs', skin ? '' : getRarityTextClass(drop.rarity)].join(' ')}
                      style={rarityColor ? { color: rarityColor } : undefined}
                    >
                      {skin ? getSkinRarityLabel(skin) : getRarityLabel(drop.rarity)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : (
        <CaseStatsSection
          caseDef={caseDef}
          caseStats={caseStats}
          marketSimulationEnabled={state.settings.marketSimulationEnabled || state.activeMarketEvents.length > 0}
          marketHistory={priceHistoryForSkin(caseStats.bestDrop?.skin.id, state)}
        />
      )}

      {pendingLicenseOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-0 sm:p-4">
          <div aria-label={`Unlock ${caseDef.name}`} className="min-h-dvh w-full max-w-none overflow-y-auto border border-cs-amber bg-cs-panel p-5 shadow-glow sm:min-h-0 sm:max-h-[calc(100dvh-2rem)] sm:max-w-md" role="dialog">
            <p className="font-mono text-[10px] uppercase text-cs-amber">License Required</p>
            <h4 className="mt-2 text-xl font-semibold text-cs-text">Unlock {caseDef.name}</h4>
            <p className="mt-3 text-sm text-cs-muted">
              Buy this license to unlock {caseDef.name}. You'll still pay for each case opening.
            </p>
            <dl className="mt-3 space-y-1 text-sm text-cs-text"><div className="flex justify-between gap-3"><dt>License Price:</dt><dd>{formatCurrency(licenseCost)}</dd></div><div className="flex justify-between gap-3"><dt>Cash After Purchase:</dt><dd>{formatCurrency(Math.max(0, state.money - licenseCost))}</dd></div><div className="flex justify-between gap-3"><dt>Opening Cost:</dt><dd>{formatCurrency(caseDef.cost)}</dd></div></dl>
            <p className="mt-2 text-xs text-cs-muted">Case licenses reset after Prestige.</p>
            {!canAffordLicense ? (
              <p className="mt-3 border border-rarity-covert bg-rarity-covert/10 px-3 py-2 text-sm text-rarity-covert">
                You need {formatCurrency(licenseCost)} to unlock this case.
              </p>
            ) : null}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button
                className="min-h-11 border border-cs-border px-3 py-2 text-sm font-semibold text-cs-muted transition-colors hover:text-cs-text"
                onClick={() => setPendingLicenseOpen(undefined)}
                type="button"
              >
                Not Now
              </button>
              <button
                className="min-h-11 border border-cs-amber bg-cs-amber/10 px-3 py-2 text-sm font-semibold text-cs-amber transition-colors hover:bg-cs-amber/20 disabled:cursor-not-allowed disabled:border-cs-border disabled:bg-transparent disabled:text-cs-muted disabled:opacity-60"
                disabled={!canAffordLicense}
                onClick={handleConfirmLicensePurchase}
                type="button"
              >
                Buy License
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {showLicenseSuccess ? <div aria-label="New Case Unlocked" className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-3" role="dialog">
        <div className="w-full max-w-md border border-rarity-special bg-cs-panel bg-[radial-gradient(ellipse_at_50%_30%,rgb(251_191_36_/_0.2),transparent_60%)] p-5 text-center shadow-glow">
          <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-rarity-special"><BadgeCheck size={19}/> License acquired</span>
          <AssetImage alt={caseDef.name} className="mx-auto h-32 w-32 object-contain motion-safe:animate-[pulse_1s_ease-in-out_1]" src={caseDef.image} />
          <h4 className="mt-3 text-xl font-semibold text-rarity-special">New Case Unlocked!</h4>
          <p className="mt-2 text-sm text-cs-text">{caseDef.name} is ready. Each opening still costs {formatCurrency(caseDef.cost)} before credits.</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2"><button className="min-h-11 border border-rarity-special px-3 text-rarity-special" onClick={() => { setAwaitingLicense(undefined); if (awaitingLicense) onOpen(awaitingLicense.quantity, awaitingLicense.options) }} type="button">Open This Case</button><button className="min-h-11 border border-cs-border px-3 text-cs-text" onClick={() => setAwaitingLicense(undefined)} type="button">Explore Cases</button></div>
        </div>
      </div> : null}
    </aside>
  )
}

export function CaseSelectionView() {
  const { caseDefinitions, dispatch, openCase, purchaseCaseLicense, state, toggleCaseFavorite } = useGame()
  const [searchParams, setSearchParams] = useSearchParams()
  const [filter, setFilter] = useSessionStorageState<CaseFilter>('cases:filter', 'all')
  const [sort, setSort] = useSessionStorageState<CaseSort>('cases:sort', 'cost')
  const casesWithDisplayData = useMemo(() => {
    return sortCases(filterCases(caseDefinitions, filter), sort, state)
  }, [caseDefinitions, filter, sort, state])
  const [selectedCaseId, setSelectedCaseId] = useSessionStorageState<string | undefined>('cases:selected-case', undefined)
  const selectCase = useCallback((caseId: string) => {
    setSelectedCaseId(caseId)
    const params = new URLSearchParams(searchParams)
    params.set('case', caseId)
    if (params.get('guide') === '1' && !Number(params.get('step'))) params.set('step','1')
    setSearchParams(params, { replace: true, preventScrollReset: true })
    if (window.innerWidth < 1280) requestAnimationFrame(() => {
      const panel = document.getElementById('case-quote')
      panel?.focus({preventScroll:true})
      panel?.scrollIntoView?.({ block: 'start' })
    })
    dispatch({ type: 'UPDATE_FEATURE_UNLOCK_STATE', featureUnlocks: { selectedCaseId: caseId } })
    window.dispatchEvent(new CustomEvent('tutorial:case-selected', { detail: caseId }))
  }, [dispatch, searchParams, setSearchParams, setSelectedCaseId])
  const selectedCase = useMemo(() => {
    return (
      casesWithDisplayData.find((caseDef) => caseDef.id === searchParams.get('case')) ??
      casesWithDisplayData.find((caseDef) => caseDef.id === selectedCaseId) ??
      casesWithDisplayData.find((caseDef) => caseDef.id === state.ui.featureUnlocks.selectedCaseId) ??
      casesWithDisplayData[0]
    )
  }, [casesWithDisplayData, searchParams, selectedCaseId, state.ui.featureUnlocks.selectedCaseId])
  const selectedBestDrop = selectedCase
    ? getBestPossibleDrop(selectedCase, skinsById, state.marketValues)
    : undefined
  const selectedCanOpen = selectedCase ? canOpenCaseFromSelection(selectedCase, state) : false
  const starterCaseId = [...caseDefinitions].filter((candidate) => canOpenCaseFromSelection(candidate, state) && getOpeningCreditQuote(candidate.cost, state.dailyRewards.openingCredits).cashCost <= state.money).sort((a, b) => a.cost - b.cost)[0]?.id
  const discovered = useMemo(() => new Set(state.collectionBook.map(entry => entry.skinId)), [state.collectionBook])
  const favoriteCaseIds = useMemo(() => new Set(state.favoriteCaseIds), [state.favoriteCaseIds])
  function handleOpenCase(quantity: number, options: CaseOpenOptions) {
    if (selectedCase) dispatch({ type: 'UPDATE_FEATURE_UNLOCK_STATE', featureUnlocks: { selectedCaseId: selectedCase.id } })
    if (searchParams.get('guide') === '1') {
      const params = new URLSearchParams(searchParams)
      params.set('step','3')
      setSearchParams(params, {replace:true, preventScrollReset:true})
    }
    openCase(selectedCase?.id ?? '', quantity, options)
  }

  return (
    <section className="flex min-h-0 w-full flex-col border border-cs-border bg-cs-surface p-2 sm:p-3 lg:h-full">
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <h1 className="text-xl font-semibold text-cs-text">Cases</h1>
          <p className="text-sm text-cs-muted">Choose a case and open it to receive a random skin.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex flex-wrap gap-2">
            {filterOptions.map((option) => (
              <button
                aria-pressed={filter === option.value}
                className={[
                  'min-h-11 border px-3 py-2 text-sm transition-colors',
                  filter === option.value
                    ? 'border-rarity-special bg-rarity-special/10 text-rarity-special'
                    : 'border-cs-border text-cs-muted hover:text-cs-text',
                ].join(' ')}
                key={option.value}
                onClick={() => setFilter(option.value)}
                type="button"
              >
                {option.label}
              </button>
            ))}
          </div>
          <label className="flex min-h-11 items-center gap-2 border border-cs-border bg-cs-panel px-3 py-2 text-sm text-cs-muted">
            Sort
            <select
              className="min-h-9 bg-cs-surface px-2 py-1 text-cs-text outline-none"
              onChange={(event) => setSort(event.target.value as CaseSort)}
              value={sort}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <TrackedQuestWidget />
      {!starterCaseId ? <section className="mt-4 border border-cs-amber/60 bg-cs-amber/10 p-4" aria-label="Running Low on Cash"><h2 className="text-lg font-semibold text-cs-text">Running Low on Cash?</h2><p className="mt-1 text-sm leading-6 text-cs-text">You can earn more money through Work or sell skins you don't want to keep.</p><div className="mt-3 flex flex-wrap gap-2"><Link className="inline-flex min-h-11 items-center border border-cs-amber px-3 text-sm font-semibold text-cs-text" to="/work">Earn Money</Link><Link className="inline-flex min-h-11 items-center border border-cs-border px-3 text-sm font-semibold text-cs-text" to="/inventory">View Inventory</Link></div></section> : null}

      <div className="mt-2 grid min-h-0 flex-1 gap-3 lg:max-xl:overflow-y-auto xl:grid-cols-[minmax(0,1fr)_minmax(26rem,32rem)]">
        <div className="case-catalog content-card-grid grid min-h-0 content-start gap-3 xl:overflow-y-auto xl:overscroll-contain sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {casesWithDisplayData.map((caseDef) => (
            <CaseCard
              bestDrop={getBestPossibleDrop(caseDef, skinsById, state.marketValues)}
              badgeClass={getCaseBadgeClass(caseDef, state)}
              canOpen={canOpenCaseFromSelection(caseDef, state)}
              caseCost={caseDef.cost}
              caseId={caseDef.id}
              caseImage={caseDef.image}
              caseName={caseDef.name}
              missing={new Set(caseDef.dropTable.map(drop=>drop.skinId).filter(id=>!discovered.has(id))).size}
              licenseCost={requiresCaseLicense(caseDef) ? careerLicensePrice(getCaseLicenseCost(caseDef), state.careerUpgrades) : undefined}
              isFavorite={favoriteCaseIds.has(caseDef.id)}
              isSelected={caseDef.id === selectedCase?.id}
              isStarter={caseDef.id === starterCaseId}
              key={caseDef.id}
              onSelect={selectCase}
              statusLabel={getCaseStatusLabel(caseDef, state)}
              unlockLabel={getUnlockProgressLabel(caseDef, state)}
            />
          ))}
        </div>

        {selectedCase ? (
          <CaseDetailPanel
            bestDrop={selectedBestDrop}
            canOpen={selectedCanOpen}
            caseDef={selectedCase}
            isFavorite={favoriteCaseIds.has(selectedCase.id)}
            onOpen={handleOpenCase}
            onPurchaseLicense={purchaseCaseLicense}
            onToggleFavorite={toggleCaseFavorite}
            state={state}
          />
        ) : (
          <div className="grid min-h-80 place-items-center border border-cs-border bg-cs-panel p-8 text-center text-cs-muted">
            No cases match this filter.
          </div>
        )}
      </div>
    </section>
  )
}
