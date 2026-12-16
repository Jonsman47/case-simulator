import { getCurrentItemMarketValue } from '../utils/inventory'
import { message } from '../i18n/language'
import { BookOpen, Repeat2, Star, X } from 'lucide-react'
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
  onDiscover?: () => void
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
  onDiscover,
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
  const [more,setMore] = useState(false)
  const [confirmSell, setConfirmSell] = useState(false)
  const [pendingSale, setPendingSale] = useState<{ ids: string[]; transactionIds: Set<string>; initialError?: string }>()
  const [now] = useState(() => Date.now())
  const modalRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLElement>(null)
  useDialogFocus({ containerRef: modalRef, initialFocusRef: closeButtonRef, isActive: items.length > 0 && !inspectId && !confirmSell, onEscape: onClose })
  useDialogFocus({ containerRef: confirmRef, isActive: confirmSell, onEscape: ()=>setConfirmSell(false) })

  const discoveries = useMemo(()=>new Set(newDiscoveryItemIds),[newDiscoveryItemIds])
  const sortedItems = useMemo(()=>groupItemsByRarity(items).flatMap(group => group.items),[items])
  const totalValue = items.reduce((total, item) => total + item.marketValue, 0)
  const capsules = !!items[0]?.stickerGrade
  const repeats = items.length - new Set(items.map(item=>item.id)).size
  const openingNumbers = new Map(items.map((item, index) => [item.instanceId, index + 1]))
  const ownedItems = useMemo(() => {
    const inventoryById = new Map(inventory.map((item) => [item.instanceId, item]))
    return items.flatMap((item) => inventoryById.get(item.instanceId) ?? [])
  }, [inventory, items])
  const autoSoldIds = new Set(autoSoldItems.map(item => item.instanceId))
  const manualProceeds = transactions.reduce((sum, sale) =>
    sale.type === 'instant-sale' && sale.source !== 'auto-sell' && openingNumbers.has(sale.item.instanceId)
      ? sum + sale.price : sum, 0)
  const paidTotal = saleValue + manualProceeds
  const ownedIds = useMemo(() => new Set(ownedItems.map((item) => item.instanceId)), [ownedItems])
  const unavailable = new Set(protectedIds)
  const best = useMemo(()=>{
    const result = new Map<string,{id:string;price:number}>()
    const opened = new Set(items.map(i=>i.id))
    for (const item of inventory) {
      if(!opened.has(item.id)) continue
      const price = marketValues ? getCurrentItemMarketValue(item,marketValues) : item.marketValue
      if(price>(result.get(item.id)?.price ?? -1)) result.set(item.id,{id:item.instanceId,price})
    }
    return result
  },[inventory,items,marketValues])
  const eligible = ownedItems.filter(item=>!unavailable.has(item.instanceId) && !item.isLocked && !item.isFavorited &&
    (item.instantSaleAvailableAt ?? 0)<=now && getSelectedItemsValue([item.instanceId])>0)
  const spares = eligible.filter(item=>best.get(item.id)?.id!==item.instanceId && !item.appliedStickers?.length)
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
    ? soldCount === 1 ? message('Sold one item for {0}.', formatCurrency(actualAmount))
      : message('Sold {0} items for {1}.', soldCount, formatCurrency(actualAmount))
    : soldCount > 0 ? message('Sold {0} of {1} items for {2}.', soldCount, pendingSale.ids.length, formatCurrency(actualAmount)) : lastError ?? 'No items were sold.'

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
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase text-rarity-special">{caseName}</p>
            <h2 data-onboarding-target="opening-result" className="text-xl font-semibold text-cs-text">{capsules?'Your Capsule Results':'Your Case Results'}</h2>
            <p className="mt-1 text-sm text-cs-muted">{repeats>0 && <>Repeats in this batch · {repeats}</>}</p>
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
          <div className="flex shrink-0 items-center gap-2">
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
          {protectedItems.length > 0 ? <p className="mt-1 text-xs text-cs-amber">{message('Protected or on resale hold · {0}', protectedItems.length)}</p> : null}
          {invalidQuoteItems.length > 0 ? <p className="mt-1 text-xs text-cs-amber">{message('No instant sale offer · {0}', invalidQuoteItems.length)}</p> : null}
        </div>
        {saleReport ? <p className="mt-3 border border-cs-green p-3 text-sm" role="status">{saleReport}</p> : null}

        <div className="batch-cards mt-2 grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {sortedItems.map((item) => (
                    <DropSummaryCard
                      onDiscovery={discoveries.has(item.instanceId) ? ()=>{onDiscover?.();onClose();navigate('/album?card='+encodeURIComponent(item.id))} : undefined}
                      skipAnimations={skipAnimations}
                      isHighlighted={isExcitingDrop(item)}
                      item={item}
                      openingNumber={openingNumbers.get(item.instanceId)}
                      key={item.instanceId}
                      selected={selectedIds.has(item.instanceId)}
                      autoSold={autoSoldIds.has(item.instanceId)}
                      owned={ownedIds.has(item.instanceId)}
                      onSelect={() => setSelectedIds((current) => { const next = new Set(current); if (next.has(item.instanceId)) next.delete(item.instanceId); else next.add(item.instanceId); return next })}
                      onInspect={() => setInspectId(item.instanceId)}
                    />
                  ))}
        </div>
        </div>
        <div data-expanded={more} className="result-tools z-10 flex shrink-0 flex-wrap gap-2 border-t border-cs-border bg-cs-surface p-3 text-sm">
          <div className="flex w-full flex-wrap gap-x-3 gap-y-1 text-xs text-cs-muted">
            {paidTotal > 0 && <strong className="text-cs-green">Instant Sale Total: {formatCurrency(paidTotal)} · Paid</strong>}
            {ownedItems.length > 0 && <span>{message('{0} of {1} Selected',selectedItems.length,ownedItems.length)}</span>}
            {selectedItems.length > 0 && <span>{paidTotal > 0 ? 'Sell selected for' : 'Instant Sale Total'}: {formatCurrency(netTotal)}</span>}
          </div>
          <button className="result-more min-h-11 border border-cs-border px-3" aria-expanded={more} onClick={()=>setMore(!more)}>{more?"Less":"More"}</button>
          {ownedItems.length > 0 && <>
          <button className="result-extra min-h-9 border border-cs-border px-2" onClick={() => setSelectedIds(new Set(eligible.map(item=>item.instanceId)))} type="button">Select All</button>
          <button className="result-extra min-h-9 border border-cs-border px-2" onClick={() => setSelectedIds(new Set())} type="button">Clear Selection</button>
          <button className="min-h-11 border border-cs-green px-3 font-semibold text-cs-green disabled:opacity-40" disabled={selectedItems.length === 0 || netTotal <= 0 || protectedItems.length > 0 || invalidQuoteItems.length > 0 || Boolean(pendingSale && !saleSettled)} onClick={() => setConfirmSell(true)} type="button">Sell Selected</button>
          <button className="result-extra min-h-11 border border-cs-border px-3 disabled:opacity-40" disabled={selectedItems.length === 0 || !canListOnMarket} onClick={() => { onClose(); navigate(`/cswear?tab=sell&items=${encodeURIComponent(selectedItemIds.join(','))}`) }} title={canListOnMarket ? undefined : 'Reach Career level 3 to unlock CSWEAR'} type="button">List on CSWEAR</button>
          {spares.length>0 && <button className="result-extra min-h-11 border border-cs-border px-3" onClick={()=>setSelectedIds(new Set(spares.map(i=>i.instanceId)))} type="button">Select spares · {spares.length}</button>}
          </>}
          <button className="min-h-11 border border-cs-border px-3" onClick={onClose} type="button">Close</button>
          <button className="result-extra min-h-11 border border-cs-border px-3" onClick={() => { onClose(); navigate('/auto-sell') }} type="button">Auto-Sell</button>
          {onOpenAgain ? <button className="min-h-11 border border-rarity-special px-3 text-rarity-special" onClick={onOpenAgain} type="button"><Repeat2 className="mr-1 inline" size={16} />Open Another {openedCount}</button> : null}
        </div>
        {confirmSell ? <div className="fixed inset-0 z-20 grid place-items-center bg-black/80 p-3"><section ref={confirmRef} aria-modal="true" aria-label="Confirm instant sale" className="max-h-[94dvh] w-full overflow-y-auto max-w-md border border-cs-border bg-cs-panel p-5" role="alertdialog"><h3 className="text-xl font-semibold">Confirm instant sale</h3><p className="mt-2 text-sm">Sold items leave your inventory immediately.</p><div className="mt-4 space-y-1 text-sm"><p>Items selected · {selectedItems.length}</p><p>Estimated Value: {formatCurrency(estimatedValue)}</p><p>Instant Sell deduction (15%): {formatCurrency(estimatedValue - netTotal)}</p><p>Cash You'll Receive: {formatCurrency(netTotal)}</p></div><div className="mt-5 flex gap-2"><button className="min-h-11 border border-cs-border px-3" onClick={() => setConfirmSell(false)} type="button">Cancel</button><button className="min-h-11 border border-cs-green px-3 text-cs-green" onClick={sellSelected} type="button">{message('Sell items ({0})',selectedItems.length)}</button></div></section></div> : null}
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
  onDiscovery,
  skipAnimations,
  isCompact = false,
  isHighlighted = false,
  item,
  openingNumber,
  selected = false,
  autoSold = false,
  owned = true,
  onSelect,
  onInspect,
}: {
  onDiscovery?: () => void
  skipAnimations?: boolean
  isCompact?: boolean
  isHighlighted?: boolean
  item: SkinInstance
  openingNumber?: number
  selected?: boolean
  autoSold?: boolean
  owned?: boolean
  onSelect?: () => void
  onInspect?: () => void
}) {
  const rarityColor = getSkinRarityColor(item)

  return (
    <article
      className={[
        'relative border bg-cs-surface p-2',
        isHighlighted ? 'shadow-glow' : '',
      ].join(' ')}
      style={{ borderColor: rarityColor }}
    >
      <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-xs"><span className="font-mono text-rarity-special">{item.stickerGrade?'Capsule':'Case'} {String(openingNumber ?? 1).padStart(2, '0')}</span>{onSelect && owned ? <label className="flex min-h-10 items-center gap-2"><input className="h-5 w-5" aria-label={message(item.stickerGrade ? 'Select {0}, capsule {1}' : 'Select {0}, case {1}', item.weapon+' | '+item.finish, openingNumber ?? 1)} checked={selected} onChange={onSelect} type="checkbox" />{selected ? 'Selected' : 'Select'}</label> : autoSold ? <span className="text-red-400">Auto-sold</span> : <span className="text-cs-muted">No longer held</span>}</div>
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
      {autoSold && <span aria-hidden="true" translate="no" className="pointer-events-none mx-auto my-3.5 block w-fit -rotate-[18deg] rounded border-[3px] border-red-500 bg-black/75 px-3 py-0.5 text-2xl font-black tracking-widest text-red-500 shadow-lg">SOLD</span>}
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase text-cs-muted">
          {item.stickerGrade ?? getSkinRarityLabel(item)}
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-xs text-cs-green">
          {isHighlighted ? <Star fill="currentColor" size={12} /> : null}
          {formatCurrency(item.marketValue)}
        </span>
      </div>
      {onDiscovery && <button className="discovery-stamp" data-skip={skipAnimations} onClick={onDiscovery}><BookOpen size={16}/>New in your book</button>}
      {onInspect ? <button className="mt-1 min-h-8 border border-cs-border px-2 text-xs" onClick={onInspect} type="button">Inspect</button> : null}
    </article>
  )
}
