import { getCurrentItemMarketValue } from '../utils/inventory'
import { Repeat2, Star, X } from 'lucide-react'
import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import type { GameState } from '../data/gameState'
import { Rarity, type SkinInstance } from '../data/models'
import { getSkinRarityColor } from '../data/rarities'
import { formatCurrency } from '../utils/format'
import { getSkinRarityLabel, getWearLabel } from '../utils/itemLabels'
import { AssetImage } from './AssetImage'
import { isPremiumRevealDrop } from '../utils/openingAnimation'
import { useDialogFocus } from '../hooks/useDialogFocus'
const ItemDetailModal = lazy(() => import('./ItemDetailModal').then((module) => ({ default: module.ItemDetailModal })))

export interface BatchOpenSummaryModalProps {
  autoSoldItems: SkinInstance[]
  protectedIds?: string[]
  caseName: string
  careerXpEarned?: number
  items: SkinInstance[]
  inventory: SkinInstance[]
  marketValues?: GameState['marketValues']
  transactions: GameState['marketplace']['transactions']
  getSelectedItemsValue: (itemIds: string[]) => number
  onSellSelected: (itemIds: string[], expectedTotal?: number) => void
  onToggleFavorite: (itemId: string) => void
  onToggleLock: (itemId: string) => void
  lastError?: string
  newDiscoveryItemIds?: string[]
  onClose: () => void
  onOpenAgain?: () => void
  openedCount: number
  openingCost?: number
  openingFundsUsed?: number
  settlement?: { balance: number, bonus: number }
  cashSpent?: number
  saleValue: number
  skipAnimations: boolean
  canListOnMarket?: boolean
}

const rarityOrder = [
  Rarity.Contraband,
  Rarity.SpecialItem,
  Rarity.Covert,
  Rarity.Classified,
  Rarity.Restricted,
  Rarity.MilSpec,
  Rarity.Industrial,
  Rarity.Consumer,
]

function isExcitingDrop(item: SkinInstance) {
  return isPremiumRevealDrop(item)
}

function groupItemsByRarity(items: SkinInstance[]) {
  const itemsByRarity = new Map<Rarity, SkinInstance[]>()

  for (const item of items) {
    itemsByRarity.set(item.rarity, [...(itemsByRarity.get(item.rarity) ?? []), item])
  }

  return rarityOrder
    .map((rarity) => ({
      items: [...(itemsByRarity.get(rarity) ?? [])].sort((left, right) => right.marketValue - left.marketValue),
      rarity,
    }))
    .filter((group) => group.items.length > 0)
}

export function BatchOpenSummaryModal({
  autoSoldItems,
  protectedIds = [],
  caseName,
  careerXpEarned = 0,
  items,
  inventory,
  marketValues,
  transactions,
  getSelectedItemsValue,
  onSellSelected,
  onToggleFavorite,
  onToggleLock,
  lastError,
  newDiscoveryItemIds = [],
  onClose,
  onOpenAgain,
  openedCount,
  openingCost,
  openingFundsUsed = 0,
  cashSpent,
  settlement,
  saleValue,
  skipAnimations,
  canListOnMarket = true,
}: BatchOpenSummaryModalProps) {
  const navigate = (path: string) => { window.history.pushState(null, '', path); window.dispatchEvent(new PopStateEvent('popstate')) }
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [inspectId, setInspectId] = useState<string>()
  const [confirmSell, setConfirmSell] = useState(false)
  const [pendingSale, setPendingSale] = useState<{ ids: string[]; transactionIds: Set<string>; initialError?: string }>()
  const [now] = useState(() => Date.now())
  const modalRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  useDialogFocus({ containerRef: modalRef, initialFocusRef: closeButtonRef, isActive: items.length > 0, onEscape: onClose })

  const sortedItems = groupItemsByRarity(items).flatMap((group) => group.items)
  const totalValue = items.reduce((total, item) => total + item.marketValue, 0)
  void skipAnimations
  const capsules = !!items[0]?.stickerGrade
  const repeats = items.length - new Set(items.map(item=>item.id)).size
  const openingNumbers = new Map(items.map((item, index) => [item.instanceId, index + 1]))
  const ownedItems = useMemo(() => {
    const inventoryById = new Map(inventory.map((item) => [item.instanceId, item]))
    return items.flatMap((item) => inventoryById.get(item.instanceId) ?? [])
  }, [inventory, items])
  const ownedIds = useMemo(() => new Set(ownedItems.map((item) => item.instanceId)), [ownedItems])
  const unavailable = new Set(protectedIds)
  const best = new Map<string,SkinInstance>()
  const value = (item: SkinInstance) => marketValues ? getCurrentItemMarketValue(item,marketValues) : item.marketValue
  for (const item of inventory) {
    const current = best.get(item.id)
    if (!current || value(item)>value(current)) best.set(item.id,item)
  }
  const eligible = ownedItems.filter(item=>!unavailable.has(item.instanceId) && !item.isLocked && !item.isFavorited &&
    (item.instantSaleAvailableAt ?? 0)<=now && getSelectedItemsValue([item.instanceId])>0)
  const spares = eligible.filter(item=>best.get(item.id)?.instanceId!==item.instanceId && !item.appliedStickers?.length)
  const selectedItems = ownedItems.filter((item) => selectedIds.has(item.instanceId))
  const selectedItemIds = selectedItems.map((item) => item.instanceId)
  const estimatedValue = selectedItems.reduce((sum, item) => sum + (marketValues ? getCurrentItemMarketValue(item, marketValues) : item.marketValue), 0)
  const netTotal = getSelectedItemsValue(selectedItemIds)
  const protectedItems = selectedItems.filter((item) => unavailable.has(item.instanceId) || item.isLocked || item.isFavorited || (item.instantSaleAvailableAt ?? 0) > now)
  const invalidQuoteItems = selectedItems.filter((item) => !protectedItems.includes(item) && getSelectedItemsValue([item.instanceId]) <= 0)
  const inspectItem = ownedItems.find((item) => item.instanceId === inspectId) ?? items.find((item) => item.instanceId === inspectId)
  const newSales = pendingSale ? transactions.filter((transaction) => transaction.type === 'instant-sale' && !pendingSale.transactionIds.has(transaction.id) && pendingSale.ids.includes(transaction.item.instanceId)) : []
  const soldCount = new Set(newSales.map((sale) => sale.item.instanceId)).size
  const stillOwnedCount = pendingSale?.ids.filter((id) => inventory.some((item) => item.instanceId === id)).length ?? 0
  const saleSettled = Boolean(pendingSale && (soldCount > 0 || stillOwnedCount < pendingSale.ids.length || (lastError && lastError !== pendingSale.initialError)))
  const actualAmount = newSales.reduce((sum, sale) => sum + sale.price, 0)
  const saleReport = !pendingSale || !saleSettled ? undefined : soldCount === pendingSale.ids.length
    ? `Sold ${soldCount} skins for ${formatCurrency(actualAmount)}.`
    : soldCount > 0 ? `Sold ${soldCount} of ${pendingSale.ids.length} skins for ${formatCurrency(actualAmount)}. ${pendingSale.ids.length - soldCount} could not be sold.` : lastError ?? 'No skins were sold.'

  function sellSelected() {
    setPendingSale({ ids: selectedItemIds, transactionIds: new Set(transactions.map((transaction) => transaction.id)), initialError: lastError })
    onSellSelected(selectedItemIds, netTotal)
    setConfirmSell(false)
  }

  if (items.length === 0) return null

  return (
    <div className="fixed inset-0 z-[90] grid items-start justify-items-center overflow-y-auto bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <section
        aria-label="Case opening batch summary"
        aria-modal="true"
        className="relative flex h-dvh max-h-dvh w-full max-w-none flex-col overflow-hidden border border-cs-border bg-cs-surface p-2 text-cs-text shadow-glow sm:h-[calc(100dvh-2rem)] sm:max-w-6xl sm:p-3"
        ref={modalRef}
        role="dialog"
        tabIndex={-1}
      >
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase text-rarity-special">{caseName}</p>
            <h2 className="text-xl font-semibold text-cs-text">{capsules?'Your Capsule Results':'Your Case Results'}</h2>
            <p className="mt-1 text-sm text-cs-muted">{!capsules && <>New discoveries · {newDiscoveryItemIds.length} · </>}Repeats in this batch · {repeats}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              <SummaryPill label={capsules?'Capsules Opened':'Cases Opened'} value={openedCount.toLocaleString()} />
              <SummaryPill label="Estimated Drop Value" value={formatCurrency(totalValue)} tone="green" />
              {autoSoldItems.length > 0 ? <SummaryPill label="Auto-Sell Proceeds" value={formatCurrency(saleValue)} tone="green" /> : null}
              {openingCost !== undefined ? <SummaryPill label="Total Opening Cost" value={formatCurrency(openingCost)} /> : null}
              {openingFundsUsed > 0 ? <><SummaryPill label="Opening Funds Used" value={formatCurrency(openingFundsUsed)} /><SummaryPill label="Cash Spent" value={formatCurrency(cashSpent ?? 0)} /></> : null}
              {settlement && <>{settlement.bonus !== 0 && <SummaryPill label="Other cash" value={formatCurrency(settlement.bonus)} />}<SummaryPill label="Wallet after opening" value={formatCurrency(settlement.balance)} /></>}
              {careerXpEarned > 0 ? <SummaryPill label="Career XP" value={`+${careerXpEarned}`} /> : null}
            </div>
          </div>
          <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
            <button
              aria-label="Close opening summary"
              className="grid h-11 w-11 shrink-0 place-items-center border border-cs-border text-cs-muted transition-colors hover:text-cs-text"
              onClick={onClose}
              ref={closeButtonRef}
              title="Close"
              type="button"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="mt-2 text-sm">
          {protectedItems.length > 0 ? <p className="mt-1 text-xs text-cs-amber">{protectedItems.length} selected skin{protectedItems.length === 1 ? '' : 's'} cannot be sold while protected or resale-held.</p> : null}
          {invalidQuoteItems.length > 0 ? <p className="mt-1 text-xs text-cs-amber">{invalidQuoteItems.length} skins can't be sold right now. No valid Instant Sale quote.</p> : null}
        </div>
        {saleReport ? <p className="mt-3 border border-cs-green p-3 text-sm" role="status">{saleReport}</p> : null}

        <div className="mt-2 grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {sortedItems.map((item) => (
                    <DropSummaryCard
                      isHighlighted={isExcitingDrop(item)}
                      item={item}
                      openingNumber={openingNumbers.get(item.instanceId)}
                      key={item.instanceId}
                      selected={selectedIds.has(item.instanceId)}
                      owned={ownedIds.has(item.instanceId)}
                      onSelect={() => setSelectedIds((current) => { const next = new Set(current); if (next.has(item.instanceId)) next.delete(item.instanceId); else next.add(item.instanceId); return next })}
                      onInspect={() => setInspectId(item.instanceId)}
                    />
                  ))}
        </div>
        </div>
        <div className="z-10 flex shrink-0 flex-wrap gap-2 border-t border-cs-border bg-cs-surface p-3 text-sm">
          <p className="w-full text-xs text-cs-muted"><span>{selectedItems.length} of {ownedItems.length} Selected</span> · <span>Instant Sale Total: {formatCurrency(netTotal)}</span></p>
          <button className="min-h-9 border border-cs-border px-2" onClick={() => setSelectedIds(new Set(eligible.map(item=>item.instanceId)))} type="button">Select All</button>
          <button className="min-h-9 border border-cs-border px-2" onClick={() => setSelectedIds(new Set())} type="button">Clear Selection</button>
          <button className="min-h-11 border border-cs-green px-3 font-semibold text-cs-green disabled:opacity-40" disabled={selectedItems.length === 0 || netTotal <= 0 || protectedItems.length > 0 || invalidQuoteItems.length > 0 || Boolean(pendingSale && !saleSettled)} onClick={() => setConfirmSell(true)} type="button">Sell Selected</button>
          <button className="min-h-11 border border-cs-border px-3 disabled:opacity-40" disabled={selectedItems.length === 0 || !canListOnMarket} onClick={() => { onClose(); navigate(`/cswear?tab=sell&items=${encodeURIComponent(selectedItemIds.join(','))}`) }} title={canListOnMarket ? undefined : 'Reach Career level 3 to unlock CSWEAR'} type="button">List on CSWEAR</button>
          {spares.length>0 && <button className="min-h-11 border border-cs-border px-3" onClick={()=>setSelectedIds(new Set(spares.map(i=>i.instanceId)))} type="button">Select spares · {spares.length}</button>}
          <button className="min-h-11 border border-cs-border px-3" onClick={onClose} type="button">Close</button>
          <button className="min-h-11 border border-cs-border px-3" onClick={() => { onClose(); navigate('/auto-sell') }} type="button">Auto-Sell</button>
          {onOpenAgain ? <button className="min-h-11 border border-rarity-special px-3 text-rarity-special" onClick={onOpenAgain} type="button"><Repeat2 className="mr-1 inline" size={16} />Open Another {openedCount}</button> : null}
        </div>
        {confirmSell ? <div className="fixed inset-0 z-20 grid place-items-center bg-black/80 p-3"><section aria-label="Confirm instant sale" className="w-full max-w-md border border-cs-border bg-cs-panel p-5" role="alertdialog"><h3 className="text-xl font-semibold">Sell {selectedItems.length} Skins?</h3><p className="mt-2 text-sm">You'll receive {formatCurrency(netTotal)} immediately. These skins will be removed from your inventory.</p><div className="mt-4 space-y-1 text-sm"><p>Skins Selected: {selectedItems.length}</p><p>Estimated Value: {formatCurrency(estimatedValue)}</p><p>Instant Sell deduction (15%): {formatCurrency(estimatedValue - netTotal)}</p><p>Cash You'll Receive: {formatCurrency(netTotal)}</p></div><div className="mt-5 flex gap-2"><button className="min-h-11 border border-cs-border px-3" onClick={() => setConfirmSell(false)} type="button">Cancel</button><button className="min-h-11 border border-cs-green px-3 text-cs-green" onClick={sellSelected} type="button">Sell {selectedItems.length} Skins</button></div></section></div> : null}
        {inspectItem ? <Suspense fallback={null}><ItemDetailModal item={inspectItem} isOwned={ownedIds.has(inspectItem.instanceId)} onClose={() => setInspectId(undefined)} onSell={(id) => { setSelectedIds(new Set([id])); setInspectId(undefined); setConfirmSell(true) }} onToggleFavorite={onToggleFavorite} onToggleLock={onToggleLock} onListOnCSWear={(id) => { onClose(); navigate(`/cswear?tab=sell&item=${encodeURIComponent(id)}`) }} marketValues={marketValues} /></Suspense> : null}
      </section>
    </div>
  )
}

function SummaryPill({
  label,
  tone = 'default',
  value,
}: {
  label: string
  tone?: 'default' | 'green' | 'special'
  value: string
}) {
  const valueClass =
    tone === 'green' ? 'text-cs-green' : tone === 'special' ? 'text-rarity-special' : 'text-cs-text'

  return (
    <span className="border border-cs-border bg-cs-panel px-3 py-2">
      <span className="font-mono text-[10px] uppercase text-cs-muted">{label}</span>{' '}
      <span className={`font-mono text-xs font-semibold ${valueClass}`}>{value}</span>
    </span>
  )
}

function DropSummaryCard({
  isCompact = false,
  isHighlighted = false,
  item,
  openingNumber,
  selected = false,
  owned = true,
  onSelect,
  onInspect,
}: {
  isCompact?: boolean
  isHighlighted?: boolean
  item: SkinInstance
  openingNumber?: number
  selected?: boolean
  owned?: boolean
  onSelect?: () => void
  onInspect?: () => void
}) {
  const rarityColor = getSkinRarityColor(item)

  return (
    <article
      className={[
        'border bg-cs-surface p-2',
        isHighlighted ? 'shadow-glow' : '',
      ].join(' ')}
      style={{ borderColor: rarityColor }}
    >
      <div className="mb-1 flex items-center justify-between gap-1 text-[10px]"><span className="font-mono text-rarity-special">{item.stickerGrade?'Capsule':'Case'} {String(openingNumber ?? 1).padStart(2, '0')}</span>{onSelect && owned ? <label className="flex items-center gap-1"><input aria-label={`Select ${item.weapon} | ${item.finish}, ${item.stickerGrade?'capsule':'case'} ${openingNumber}`} checked={selected} onChange={onSelect} type="checkbox" />{selected ? 'Selected' : 'Select'}</label> : <span className="text-cs-muted">Auto-sold</span>}</div>
      <div className="flex items-center gap-2">
        {onInspect ? <button aria-label={`Inspect ${item.weapon} | ${item.finish}`} onClick={onInspect} type="button"><AssetImage alt="" className={isCompact ? 'h-10 w-10 object-contain' : 'h-12 w-12 object-contain'} draggable={false} src={item.image} /></button> : <AssetImage alt="" className={isCompact ? 'h-10 w-10 object-contain' : 'h-12 w-12 object-contain'} draggable={false} src={item.image} />}
        <div className="min-w-0">
          <p translate="no" className="break-words text-sm font-semibold text-cs-text">
            {item.weapon} | {item.finish}
          </p>
          <p className="mt-1 truncate font-mono text-[10px] uppercase text-cs-muted">
            {item.stickerGrade ? 'Unapplied' : getWearLabel(item.wear)}
          </p>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase text-cs-muted">
          {item.stickerGrade ?? getSkinRarityLabel(item)}
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-xs text-cs-green">
          {isHighlighted ? <Star fill="currentColor" size={12} /> : null}
          {formatCurrency(item.marketValue)}
        </span>
      </div>
      {onInspect ? <button className="mt-1 min-h-8 border border-cs-border px-2 text-xs" onClick={onInspect} type="button">Inspect</button> : null}
    </article>
  )
}
