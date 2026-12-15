import { AlertTriangle, CircleDollarSign, X } from 'lucide-react'
import { message } from '../i18n/language'
import { useDialogFocus } from '../hooks/useDialogFocus'
import { useRef, useState } from 'react'
import { formatCurrency } from '../utils/format'

export function BulkActionsToolbar({
  protectedCount = 0,
  lockedSelectedCount,
  heldSelectedCount,
  canListOnMarket = true,
  invalidSelectedCount,
  onClearSelection,
  onListSelected,
  onProtectSelected,
  onSellSelected,
  selectedCount,
  selectedValue,
  sellableCount,
}: {
  protectedCount?: number
  lockedSelectedCount: number
  heldSelectedCount: number
  canListOnMarket?: boolean
  invalidSelectedCount: number
  onClearSelection: () => void
  onListSelected: () => void
  onProtectSelected: () => void
  onSellSelected: () => void
  selectedCount: number
  selectedValue: number
  sellableCount: number
}) {
  const [isConfirming, setIsConfirming] = useState(false)
  const confirmRef = useRef<HTMLElement>(null)
  useDialogFocus({containerRef:confirmRef, isActive:isConfirming, onEscape:()=>setIsConfirming(false)})
  const hasSellableItems = !protectedCount && sellableCount > 0 && selectedValue > 0 && invalidSelectedCount === 0

  function confirmSale() {
    onSellSelected()
    setIsConfirming(false)
  }

  return (
    <>
      <div className="bulk-stock-tools fixed inset-x-3 bottom-3 z-40 flex flex-col gap-3 border border-rarity-special bg-cs-surface p-3 shadow-glow sm:sticky sm:inset-x-auto sm:top-3 sm:bottom-auto lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="font-mono text-sm uppercase text-rarity-special">{message('Selected items · {0}',selectedCount)}</p>
          <p className="mt-1 text-sm text-cs-muted">
            Instant Sale Total:{' '}
            <span className="font-semibold text-cs-green">{formatCurrency(selectedValue)}</span>
          </p>
          {protectedCount>0 && <p className="text-sm text-cs-amber">Deselect pinned or displayed items before selling.</p>}
          {lockedSelectedCount > 0 ? (
            <p className="mt-1 inline-flex items-center gap-2 text-xs text-cs-muted">
              <AlertTriangle size={14} />
              {lockedSelectedCount} locked item{lockedSelectedCount === 1 ? '' : 's'} will remain.
            </p>
          ) : null}
          {heldSelectedCount > 0 ? <p className="mt-1 text-xs text-cs-muted">{heldSelectedCount} Auction purchase{heldSelectedCount === 1 ? '' : 's'} still in the 24-hour resale hold.</p> : null}
          {invalidSelectedCount > 0 ? <p className="mt-1 text-xs text-cs-amber">{invalidSelectedCount} skins can't be sold right now. No valid Instant Sale quote.</p> : null}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <button
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-cs-border px-3 py-2 text-sm font-medium text-cs-muted transition-colors hover:text-cs-text"
            onClick={onClearSelection}
            type="button"
          >
            <X size={16} />
            Clear Selection
          </button>
          <button
            className="min-h-11 border border-cs-border px-3 py-2 text-sm text-cs-text disabled:opacity-40"
            disabled={selectedCount === 0 || !canListOnMarket}
            onClick={onListSelected}
            title={canListOnMarket ? undefined : 'Reach Career level 3 to unlock CSWEAR'}
            type="button"
          >List Selected</button>
          <button
            className="min-h-11 border border-cs-border px-3 py-2 text-sm text-cs-text disabled:opacity-40"
            disabled={selectedCount === 0 || lockedSelectedCount === selectedCount}
            onClick={onProtectSelected}
            type="button"
          >Protect Selected</button>
          <button
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-rarity-covert bg-rarity-covert/10 px-4 py-2 text-sm font-semibold text-rarity-covert transition-colors hover:bg-rarity-covert/20 disabled:cursor-not-allowed disabled:border-cs-border disabled:bg-transparent disabled:text-cs-muted disabled:opacity-60"
            disabled={!hasSellableItems}
            onClick={() => setIsConfirming(true)}
            type="button"
          >
            <CircleDollarSign size={16} />
            Sell Selected
          </button>
        </div>
      </div>

      {isConfirming ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-0 backdrop-blur-sm sm:p-4">
          <section
            ref={confirmRef}
            aria-label="Confirm bulk sale"
            aria-modal="true"
            className="flex max-h-dvh w-full max-w-none flex-col overflow-y-auto border border-rarity-covert bg-cs-surface p-5 shadow-glow sm:min-h-0 sm:max-w-md"
            role="dialog"
          >
            <h3 className="text-xl font-semibold text-cs-text">Confirm bulk sale</h3>
            <p className="mt-3 text-sm text-cs-muted">
              Sold items leave your inventory immediately.
            </p>
            <p className="mt-2 text-sm text-cs-muted">Items selected · {sellableCount}</p>
            <p className="text-sm text-cs-muted">Cash You'll Receive: {formatCurrency(selectedValue)}</p>
            <p className="mt-1 text-xs text-cs-muted">Instant sale pays 85% of each estimate, rounded per item.</p>
            {lockedSelectedCount > 0 ? (
              <p className="mt-2 text-sm text-cs-muted">
                {lockedSelectedCount} locked item{lockedSelectedCount === 1 ? '' : 's'} will be skipped.
              </p>
            ) : null}
            {heldSelectedCount > 0 ? <p className="mt-2 text-sm text-cs-muted">{heldSelectedCount} Auction purchase{heldSelectedCount === 1 ? '' : 's'} will be skipped during the resale hold.</p> : null}
            <div className="mt-5 grid gap-2 sm:flex sm:justify-end">
              <button
                className="min-h-11 border border-cs-border px-3 py-2 text-sm font-medium text-cs-muted transition-colors hover:text-cs-text"
                onClick={() => setIsConfirming(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="min-h-11 border border-rarity-covert bg-rarity-covert/10 px-3 py-2 text-sm font-semibold text-rarity-covert transition-colors hover:bg-rarity-covert/20"
                onClick={confirmSale}
                type="button"
              >
                {message('Sell items ({0})',sellableCount)}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  )
}
