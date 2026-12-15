import { message } from '../i18n/language'
import { openingBenchmarks } from '../data/openingBenchmarks'
import { Lock, PackageOpen, Ticket } from 'lucide-react'
import { memo, useEffect, useState } from 'react'
import type { CaseDefinition } from '../data/models'
import { useSessionStorageState } from '../hooks/useSessionStorageState'
import { formatCurrency } from '../utils/format'
import { getOpeningCreditQuote } from '../rewards/dailyRewards'

const batchStep = 10
const maximumDisplayedBatch = 100

export interface CaseOpenOptions {
  skipAnimations: boolean
}

export interface CaseOpenControlsProps {
  unit?: 'cases' | 'capsules'
  canOpen: boolean
  caseDef: CaseDefinition
  maxQuantity?: number
  money: number
  openingCredits?: number
  onOpen: (quantity: number, options: CaseOpenOptions) => void
  requiresLicense?: boolean
  quickOpeningLevel?: number
}

export const CaseOpenControls = memo(function CaseOpenControls({
  unit = 'cases',
  canOpen,
  caseDef,
  maxQuantity = 10,
  money,
  openingCredits = 0,
  onOpen,
  requiresLicense = false,
  quickOpeningLevel = 0,
}: CaseOpenControlsProps) {
  const proceeds = openingBenchmarks[caseDef.id]
  void quickOpeningLevel
  const [skipAnimations, setSkipAnimations] = useState(() => {
    try {
      return window.localStorage.getItem('cases:quick-opening-skip') === 'true'
    } catch { /* Preference storage is optional. */ }
    return false
  })
  useEffect(() => {
    try {
      window.localStorage.setItem('cases:quick-opening-skip', String(skipAnimations))
    } catch { /* Preference storage is optional. */ }
  }, [skipAnimations])
  const [lastQuantity, setLastQuantity] = useSessionStorageState('cases:last-quantity', 1)
  let affordableCount = Math.min(1_000_000, Math.floor((money + openingCredits) / caseDef.cost))
  while (
    affordableCount > 0 &&
    getOpeningCreditQuote(caseDef.cost, openingCredits, affordableCount).cashCost > money
  ) {
    affordableCount -= 1
  }
  const canAffordAny = affordableCount > 0
  // Keep every unlocked five-case step through the Career cap.
  const normalizedMaxQuantity = Math.max(batchStep, Math.min(maximumDisplayedBatch, Math.floor(maxQuantity)))
  const batchQuantities = Array.from(
    { length: Math.floor(normalizedMaxQuantity / batchStep) },
    (_, index) => (index + 1) * batchStep,
  )
  // Small batches are always available so the adaptive 2/3/5 presentation can
  // be used directly; progression continues to control the 10+ batch ceiling.
  const openQuantities = [...new Set([1, 2, 3, 5, 15, 25, ...batchQuantities, normalizedMaxQuantity])]
    .filter((quantity) => quantity <= normalizedMaxQuantity)
    .sort((a, b) => a - b)
  const effectiveLastQuantity = openQuantities.includes(lastQuantity) ? lastQuantity : 1
  const [cap, setCap] = useSessionStorageState('cases:payment-limit','')
  const selectedQuote = getOpeningCreditQuote(caseDef.cost, openingCredits, effectiveLastQuantity)

  return (
    <div>
      <p className="mb-2 text-xs text-cs-muted">Manual limit · {normalizedMaxQuantity} {unit}</p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-2">
        {openQuantities.map((quantity) => {
          const quote = getOpeningCreditQuote(caseDef.cost, openingCredits, quantity)
          const canAffordQuantity = money >= quote.cashCost
          const overLimit = cap !== '' && quote.fullCost > Number(cap)
          const disabled = (!canOpen && !requiresLicense) || !canAffordQuantity || overLimit
          const payment = quote.creditUsed > 0
            ? message('{0} cash + {1} credit', formatCurrency(quote.cashCost), formatCurrency(quote.creditUsed))
            : message('{0} cash', formatCurrency(quote.cashCost))
          const reason = !canOpen && !requiresLicense ? 'Case unavailable'
            : overLimit ? 'Over spending limit'
            : !canAffordQuantity ? message('Short by {0}', formatCurrency(quote.cashCost - money))
            : requiresLicense ? 'License required' : undefined

          return (
            <button
              aria-label={`Open ${quantity}`}
              aria-description={payment}
              data-guide-target={quantity === 1 ? 'open-one-button' : undefined}
              aria-pressed={effectiveLastQuantity === quantity}
              className={`inline-flex min-h-11 w-full min-w-0 items-center justify-center gap-2 whitespace-normal border px-3 py-2 text-sm font-semibold transition hover:-translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-rarity-special active:translate-y-0 disabled:cursor-not-allowed disabled:border-cs-border disabled:bg-transparent disabled:text-cs-muted disabled:opacity-60 disabled:hover:translate-y-0 ${effectiveLastQuantity === quantity ? 'border-rarity-special bg-rarity-special/25 text-rarity-special shadow-glow' : 'border-rarity-special bg-rarity-special/10 text-rarity-special hover:bg-rarity-special/20'}`}
              disabled={disabled}
              key={quantity}
              onClick={() => { setLastQuantity(quantity); onOpen(quantity, { skipAnimations }) }}
              title={reason ?? payment}
              type="button"
            >
              {disabled || requiresLicense ? <Lock className="shrink-0" size={16} /> : <PackageOpen className="shrink-0" size={16} />}
              <span className="min-w-0">{message('Open {0}',quantity)}<span className="block text-[10px] font-normal">{payment}</span>
                {overLimit && <span className="block text-[10px] text-cs-amber">Over spending limit</span>}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="inline-flex min-h-11 items-center gap-2 text-sm text-cs-muted">
          <input
            checked={skipAnimations}
            className="h-4 w-4 accent-rarity-special"
            onChange={(event) => setSkipAnimations(event.target.checked)}
            type="checkbox"
          />
          Skip Animations
        </label>
        <p className="font-mono text-[10px] uppercase text-rarity-special">Repeat preference: Open {effectiveLastQuantity}</p>
        {requiresLicense ? (
          <p className="border border-cs-border bg-cs-surface px-3 py-2 text-sm text-cs-muted">
            License required
          </p>
        ) : !canOpen ? (
          <p className="border border-cs-border bg-cs-surface px-3 py-2 text-sm text-cs-muted">
            Case unavailable
          </p>
        ) : !canAffordAny ? (
          <p className="border border-cs-border bg-cs-surface px-3 py-2 text-sm text-cs-muted">
            {message('Short by {0}', formatCurrency(getOpeningCreditQuote(caseDef.cost, openingCredits, 1).cashCost - money))}
          </p>
        ) : (
          <p className="font-mono text-xs uppercase text-cs-muted">
            Can open {affordableCount.toLocaleString()}
          </p>
        )}
      </div>
      {proceeds && <p className="mt-2 text-xs text-cs-muted">Instant sale at starting prices · Median {formatCurrency(proceeds[0])} · Mean {formatCurrency(proceeds[1])} · Rare drops can lift the average.</p>}
      <details className="mt-2 text-sm text-cs-muted">
        <summary className="cursor-pointer">Batch spending limit {cap && formatCurrency(Number(cap))}</summary>
        <label>Maximum per click including credits <input className="max-w-28 bg-cs-surface p-2" type="number" placeholder="No limit" min="0" step=".01" value={cap} onChange={e=>setCap(e.target.value)}/></label>
      </details>
      <div className="mt-3 border border-cs-border bg-cs-panel p-3 text-xs text-cs-muted" aria-label="Opening payment breakdown">
        <p>Open {effectiveLastQuantity} cost: <strong className="text-cs-text">{formatCurrency(selectedQuote.fullCost)}</strong></p>
        {selectedQuote.creditUsed > 0 ? <p className="mt-1 flex items-center gap-1"><Ticket size={13} /> Case Opening Funds used: −{formatCurrency(selectedQuote.creditUsed)}</p> : null}
        <p className="mt-1">Cash you pay: <strong className="text-cs-text">{formatCurrency(selectedQuote.cashCost)}</strong> · Wallet: {formatCurrency(money)}</p>
        {openingCredits > 0 ? <p className="mt-1">Case Opening Funds: {formatCurrency(openingCredits)}. These cover cases and capsules first. Your wallet pays the difference.</p> : null}
      </div>
    </div>
  )
})
