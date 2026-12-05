import {
  type CSSProperties,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { Boxes, CheckSquare, Copy, Repeat2, Tags } from 'lucide-react'
import { Grid } from 'react-window'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { BulkActionsToolbar } from '../components/BulkActionsToolbar'
import { InventoryFilterBar } from '../components/InventoryFilterBar'
import { InventoryItemCard } from '../components/InventoryItemCard'
import { GlossaryTerm } from '../components/GlossaryTerm'
import { InventoryValueChart } from '../components/InventoryValueChart'
import { Tooltip } from '../components/Tooltip'
import type { SkinInstance } from '../data/models'
import {
  defaultInventoryViewUiState,
  getDuplicateSkinIds,
  useInventoryFilters,
} from '../hooks/useInventoryFilters'
import { useGame } from '../hooks/useGame'
import { selectDuplicates } from '../utils/inventoryBulk'
import { formatCurrency } from '../utils/format'
import { getInventoryCapacity, getInventoryFreeSlots } from '../utils/inventoryCapacity'
import { getInstantSaleQuote } from '../marketplace/marketplace'
import { AutoSellControl } from '../components/AutoSellControl'
import { AutoSellRulesPanel } from '../components/AutoSellRulesPanel'
import { isFeatureUnlocked } from '../progression/featureUnlocks'

const ItemDetailModal = lazy(() => (
  import('../components/ItemDetailModal').then((module) => ({ default: module.ItemDetailModal }))
))

const CARD_ROW_HEIGHT_DESKTOP = 428
const CARD_ROW_HEIGHT_MOBILE = 400
const CARD_ROW_HEIGHT_LARGE_TEXT_DESKTOP = 492
const CARD_ROW_HEIGHT_LARGE_TEXT_MOBILE = 468
const CARD_ROW_HEIGHT_NARROW = 432
const CARD_ROW_HEIGHT_LARGE_TEXT_NARROW = 500
const MIN_GRID_HEIGHT = 320
const MAX_GRID_HEIGHT = 700
const GRID_SCROLLBAR_GUTTER = 16

function useElementWidth() {
  const [element, setElement] = useState<HTMLDivElement | null>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    if (!element) {
      return undefined
    }

    const updateWidth = () => {
      const nextWidth = Math.round(element.getBoundingClientRect().width)

      setWidth((currentWidth) => currentWidth === nextWidth ? currentWidth : nextWidth)
    }
    const resizeObserver = new ResizeObserver(updateWidth)

    updateWidth()
    resizeObserver.observe(element)

    return () => {
      resizeObserver.disconnect()
    }
  }, [element])

  return [setElement, width] as const
}

function getColumnCount(width: number) {
  if (width < 520) {
    return 1
  }

  if (width < 760) {
    return 2
  }

  if (width < 1000) {
    return 3
  }

  if (width < 1440) {
    return 4
  }

  return 5
}

function getCardRowHeight(width: number, largeText: boolean) {
  if (width < 340) {
    return largeText ? CARD_ROW_HEIGHT_LARGE_TEXT_NARROW : CARD_ROW_HEIGHT_NARROW
  }
  if (largeText) {
    return width < 520 ? CARD_ROW_HEIGHT_LARGE_TEXT_MOBILE : CARD_ROW_HEIGHT_LARGE_TEXT_DESKTOP
  }

  return width < 520 ? CARD_ROW_HEIGHT_MOBILE : CARD_ROW_HEIGHT_DESKTOP
}

interface GridCellProps {
  tutorialItemId?: string
  recentItemIds: Set<string>
  bulkSelectMode: boolean
  columnCount: number
  duplicateSkinIds: Set<string>
  items: SkinInstance[]
  onOpenItem: (item: SkinInstance) => void
  onToggleFavorite: (itemId: string) => void
  onToggleLock: (itemId: string) => void
  onToggleSelect: (itemId: string, index: number, isRangeSelection: boolean) => void
  selectedIds: Set<string>
}

function InventoryGridCell({
  ariaAttributes,
  bulkSelectMode,
  columnCount,
  columnIndex,
  duplicateSkinIds,
  items,
  onOpenItem,
  onToggleFavorite,
  onToggleLock,
  onToggleSelect,
  rowIndex,
  selectedIds,
  tutorialItemId,
  recentItemIds,
  style,
}: GridCellProps & {
  ariaAttributes: {
    'aria-colindex': number
    role: 'gridcell'
  }
  columnIndex: number
  rowIndex: number
  style: CSSProperties
}) {
  const itemIndex = rowIndex * columnCount + columnIndex
  const item = items[itemIndex]

  if (!item) {
    return null
  }

  return (
    <div {...ariaAttributes} data-onboarding-target={item.instanceId === tutorialItemId ? 'acquired-item' : undefined} style={style}>
      <div className="h-full p-1.5">
        <InventoryItemCard
          bulkSelectMode={bulkSelectMode}
          index={itemIndex}
          isDuplicateSkin={duplicateSkinIds.has(item.id)}
          isSelected={selectedIds.has(item.instanceId)}
          isRecent={recentItemIds.has(item.instanceId)}
          item={item}
          onOpen={onOpenItem}
          onToggleFavorite={onToggleFavorite}
          onToggleLock={onToggleLock}
          onToggleSelect={onToggleSelect}
        />
      </div>
    </div>
  )
}

export function InventoryView() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedItemId = searchParams.get('item') ?? undefined
  const navigate = useNavigate()
  const location = useLocation()
  const {
    addAutoSellRule,
    removeAutoSellRule,
    reorderAutoSellRules,
    updateAutoSellRule,
    assignTrophyItem,
    getSelectedItemsValue,
    sellItem,
    sellItems,
    state,
    toggleItemFavorite,
    toggleItemLock,
    updateInventoryViewState,
  } = useGame()
  const [recentItemIds, setRecentItemIds] = useState(() => {
    try {
      const key = 'inventory:shown-acquisitions'
      const seen = new Set<string>(JSON.parse(sessionStorage.getItem(key) ?? '[]') as string[])
      const recent = state.lastOpenedItems.filter((item) => state.inventory.some((owned) => owned.instanceId === item.instanceId) && Date.now() - item.discoveredAt < 30_000 && !seen.has(item.instanceId)).map((item) => item.instanceId)
      sessionStorage.setItem(key, JSON.stringify([...seen, ...recent].slice(-100)))
      return new Set(recent)
    } catch { return new Set<string>() }
  })
  useEffect(() => {
    if (!recentItemIds.size) return
    const timer = window.setTimeout(() => setRecentItemIds(new Set()), 2_000)
    return () => window.clearTimeout(timer)
  }, [recentItemIds])
  const [bulkSelectMode, setBulkSelectMode] = useState(false)
  const [localShowAutoSellRules, setShowAutoSellRules] = useState(false)
  const showAutoSellRules = localShowAutoSellRules || location.hash === '#auto-sell'
  useEffect(() => {
    if (!showAutoSellRules) return
    const frame = window.requestAnimationFrame(() => document.getElementById('auto-sell')?.scrollIntoView({ block: 'start' }))
    return () => window.cancelAnimationFrame(frame)
  }, [showAutoSellRules])
  const [now] = useState(() => Date.now())
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [lastSelectedIndex, setLastSelectedIndex] = useState<number | undefined>(undefined)
  const [manualItemId, setManualItemId] = useState<string | undefined>()
  const activeItemId = requestedItemId ?? manualItemId
  const setActiveItemId = useCallback((id: string | undefined) => {
    setManualItemId(id)
    if (requestedItemId) {
      const next = new URLSearchParams(searchParams)
      if (id) next.set('item', id)
      else next.delete('item')
      setSearchParams(next, { replace: true })
    }
  }, [requestedItemId, searchParams, setSearchParams])
  const [gridContainerRef, gridWidth] = useElementWidth()
  const inventoryUiState = state.ui.inventory
  const filters = inventoryUiState.filters
  const sortCriterion = inventoryUiState.sortCriterion
  const filteredItems = useInventoryFilters(state.inventory, filters, sortCriterion)
  const inventoryCapacity = getInventoryCapacity(state)
  const freeSlots = getInventoryFreeSlots(state)
  const duplicateSkinIds = useMemo(() => getDuplicateSkinIds(state.inventory), [state.inventory])
  const recentAutoSales = state.marketplace.transactions.filter((transaction) => transaction.source === 'auto-sell').slice(0, 10)
  const duplicateQuickSelectIds = useMemo(
    () => selectDuplicates(state.inventory, state.marketValues, state.autoSellRules),
    [state.autoSellRules, state.inventory, state.marketValues],
  )
  const selectedIdList = useMemo(() => Array.from(selectedIds), [selectedIds])
  const selectedItems = useMemo(() => {
    const selectedIdSet = new Set(selectedIdList)

    return state.inventory.filter((item) => selectedIdSet.has(item.instanceId))
  }, [selectedIdList, state.inventory])
  const selectedCount = selectedItems.length
  const lockedSelectedCount = useMemo(
    () => selectedItems.filter((item) => item.isLocked).length,
    [selectedItems],
  )
  const heldSelectedCount = selectedItems.filter((item) => !item.isLocked && (item.instantSaleAvailableAt ?? 0) > now).length
  const invalidSelectedCount = selectedItems.filter((item) => !item.isLocked && (item.instantSaleAvailableAt ?? 0) <= now && getInstantSaleQuote(item, state.marketValues).value <= 0).length
  const sellableSelectedCount = selectedCount - lockedSelectedCount - heldSelectedCount - invalidSelectedCount
  const selectionModeActive = bulkSelectMode || selectedCount > 0
  const selectedSaleValue = useMemo(
    () => getSelectedItemsValue(selectedIdList),
    [getSelectedItemsValue, selectedIdList],
  )
  const activeItem = useMemo(() => {
    if (!activeItemId) {
      return undefined
    }

    return state.inventory.find((item) => item.instanceId === activeItemId)
  }, [activeItemId, state.inventory])
  const activeItemSaleValue = useMemo(() => {
    if (!activeItem) {
      return undefined
    }

    return getSelectedItemsValue([activeItem.instanceId])
  }, [activeItem, getSelectedItemsValue])
  const columnCount = getColumnCount(gridWidth || 1280)
  const cardRowHeight = getCardRowHeight(gridWidth || 1280, state.settings.largeText)
  const rowCount = Math.ceil(filteredItems.length / columnCount)
  const gridHeight =
    filteredItems.length === 0
      ? 0
      : Math.min(MAX_GRID_HEIGHT, Math.max(MIN_GRID_HEIGHT, rowCount * cardRowHeight))
  const handleToggleSelect = useCallback((itemId: string, index: number, isRangeSelection: boolean) => {
    setSelectedIds((currentSelectedIds) => {
      const nextSelectedIds = new Set(currentSelectedIds)

      if (isRangeSelection && typeof lastSelectedIndex === 'number') {
        const startIndex = Math.min(lastSelectedIndex, index)
        const endIndex = Math.max(lastSelectedIndex, index)

        for (let itemIndex = startIndex; itemIndex <= endIndex; itemIndex += 1) {
          const item = filteredItems[itemIndex]

          if (item) {
            nextSelectedIds.add(item.instanceId)
          }
        }
      } else if (nextSelectedIds.has(itemId)) {
        nextSelectedIds.delete(itemId)
      } else {
        nextSelectedIds.add(itemId)
      }

      return nextSelectedIds
    })
    setLastSelectedIndex(index)
  }, [filteredItems, lastSelectedIndex])
  const cellProps = useMemo<GridCellProps>(
    () => ({
      bulkSelectMode: selectionModeActive,
      columnCount,
      duplicateSkinIds,
      items: filteredItems,
      onOpenItem: (item) => setActiveItemId(item.instanceId),
      onToggleFavorite: toggleItemFavorite,
      onToggleLock: toggleItemLock,
      onToggleSelect: handleToggleSelect,
      selectedIds,
      tutorialItemId: state.ui.onboarding.openedItemId,
      recentItemIds,
    }),
    [
      columnCount,
      duplicateSkinIds,
      filteredItems,
      handleToggleSelect,
      selectionModeActive,
      selectedIds,
      state.ui.onboarding.openedItemId,
      recentItemIds,
      setActiveItemId,
      toggleItemFavorite,
      toggleItemLock,
    ],
  )

  function clearSelection() {
    setSelectedIds(new Set())
    setLastSelectedIndex(undefined)
  }

  function selectDuplicateItems() {
    setBulkSelectMode(true)
    setSelectedIds(new Set(duplicateQuickSelectIds))
    setLastSelectedIndex(undefined)
  }

  function selectAllVisible() {
    setBulkSelectMode(true)
    setSelectedIds(new Set(filteredItems.filter((item) => !item.isLocked && !item.isFavorited && (item.instantSaleAvailableAt ?? 0) <= Date.now() && getInstantSaleQuote(item, state.marketValues).value > 0).map((item) => item.instanceId)))
  }

  function sellSelectedItems() {
    sellItems(selectedIdList, selectedSaleValue)
    clearSelection()
    setBulkSelectMode(false)
  }

  function protectSelectedItems() {
    for (const item of selectedItems) if (!item.isLocked) toggleItemLock(item.instanceId)
    clearSelection()
    setBulkSelectMode(false)
  }

  function listSelectedItem() {
    if (!selectedItems.length) return
    navigate(`/cswear?tab=sell&items=${encodeURIComponent(selectedItems.map((item) => item.instanceId).join(','))}`)
  }

  return (
    <section className="w-full border border-cs-border bg-cs-surface p-3 sm:p-5">
      {requestedItemId && !state.inventory.some((item) => item.instanceId === requestedItemId) ? <p className="mb-3 border border-cs-amber p-3 text-sm text-cs-text" role="status">This update is no longer available, but your progress has been saved.</p> : null}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div className="border-l-4 border-rarity-industrial pl-4">
          <h1 className="text-2xl font-semibold text-cs-text sm:text-3xl">Inventory</h1>
          <p className="mt-1 text-sm text-cs-muted">Select skins to sell, protect or inspect.</p>
          <details className="mt-2 text-sm text-cs-muted"><summary className="cursor-pointer text-cs-text">How It Works</summary><p className="mt-1">Every skin you receive appears here. Click a skin to see its condition, rarity, value and available actions.</p></details>
          <p className="mt-2 flex flex-wrap gap-3 text-xs text-cs-muted"><GlossaryTerm term="discovery" /><GlossaryTerm term="marketValue" /><GlossaryTerm term="wear" /></p>
          <p className="mt-2 text-sm text-cs-muted">
            {filteredItems.length} of {state.inventory.length} items
          </p>
          <p className="mt-2 inline-flex items-center gap-2 font-mono text-xs uppercase text-cs-muted">
            <Boxes size={14} /> {state.inventory.length}/{inventoryCapacity} slots / {freeSlots} free
          </p>
        </div>
        <div className="grid gap-2 md:grid-cols-[minmax(220px,280px)_minmax(240px,320px)]">
          <div className="border border-cs-border bg-cs-panel p-3">
            <p className="flex items-center gap-2 font-mono text-xs uppercase text-cs-muted">
              Inventory Value
              <Tooltip label="Explain inventory value">
                Inventory value changes with market movement, auto-sell, trade-ups, and manual sales.
              </Tooltip>
            </p>
            <p className="mt-1 text-2xl font-semibold text-cs-green">
              {formatCurrency(state.inventoryValue)}
            </p>
            <div className="mt-3 grid gap-2 sm:flex sm:flex-wrap">
          <button
            aria-pressed={selectionModeActive}
            className={[
              'inline-flex min-h-11 items-center justify-center gap-2 border px-3 py-2 text-sm font-medium transition-colors',
              selectionModeActive
                ? 'border-rarity-special bg-rarity-special/10 text-rarity-special'
                : 'border-cs-border text-cs-muted hover:text-cs-text',
            ].join(' ')}
            onClick={() => {
              if (selectionModeActive) {
                setBulkSelectMode(false)
                clearSelection()
              } else {
                setBulkSelectMode(true)
              }
            }}
            type="button"
          >
            <CheckSquare size={16} />
            Select Skins
          </button>
          <button className="min-h-11 border border-cs-border px-3 text-sm text-cs-text" onClick={selectAllVisible} type="button">Select All Visible</button>
          <button
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-cs-border px-3 py-2 text-sm font-medium text-cs-muted transition-colors hover:text-cs-text disabled:cursor-not-allowed disabled:opacity-50"
            disabled={duplicateQuickSelectIds.length === 0}
            onClick={selectDuplicateItems}
            title="Select duplicate copies while keeping the strongest version"
            type="button"
          >
            <Copy size={16} />
            Sell Duplicates
          </button>
          <button className="inline-flex min-h-10 items-center justify-center gap-2 border border-cs-border px-3 text-xs font-semibold text-cs-muted hover:border-rarity-restricted hover:text-rarity-restricted" onClick={() => navigate('/trade-ups')} type="button"><Repeat2 size={15} /> Trade-Ups</button>
          <button className="inline-flex min-h-10 items-center justify-center gap-2 border border-cs-border px-3 text-xs font-semibold text-cs-muted hover:border-rarity-special hover:text-rarity-special" onClick={() => navigate('/cswear?tab=sell')} type="button"><Tags size={15} /> List on CSWEAR</button>
          <button className="inline-flex min-h-10 items-center justify-center border border-cs-border px-3 text-xs font-semibold text-cs-muted hover:border-rarity-special hover:text-rarity-special" onClick={() => setShowAutoSellRules(true)} type="button">Auto-Sell</button>
            </div>
          </div>
          <InventoryValueChart
            currentValue={state.inventoryValue}
            history={state.inventoryValueHistory}
          />
        </div>
      </div>

      <div data-onboarding-target="inventory-filters">
        <InventoryFilterBar
          filters={filters}
          onFiltersChange={(nextFilters) =>
            updateInventoryViewState({ filters: { ...filters, ...nextFilters } })
          }
          onReset={() => updateInventoryViewState(defaultInventoryViewUiState)}
          onSortCriterionChange={(nextSortCriterion) =>
            updateInventoryViewState({ sortCriterion: nextSortCriterion })
          }
          sortCriterion={sortCriterion}
        />
      </div>

      {selectedCount > 0 ? (
        <div className="sticky top-2 z-20 mt-3 shadow-2xl">
          <BulkActionsToolbar
            canListOnMarket={isFeatureUnlocked(state, 'cswear')}
            lockedSelectedCount={lockedSelectedCount}
            heldSelectedCount={heldSelectedCount}
            invalidSelectedCount={invalidSelectedCount}
            onClearSelection={clearSelection}
            onListSelected={listSelectedItem}
            onProtectSelected={protectSelectedItems}
            onSellSelected={sellSelectedItems}
            selectedCount={selectedCount}
            selectedValue={selectedSaleValue}
            sellableCount={sellableSelectedCount}
          />
        </div>
      ) : null}

      <div className="mt-3" data-onboarding-target="inventory-grid" ref={gridContainerRef}>
        {filteredItems.length > 0 && gridWidth > 0 ? (
          <Grid
            cellComponent={InventoryGridCell}
            cellProps={cellProps}
            className="max-h-[calc(100dvh-13rem)] border border-cs-border bg-cs-bg"
            columnCount={columnCount}
            columnWidth={Math.floor((gridWidth - GRID_SCROLLBAR_GUTTER) / columnCount)}
            defaultHeight={gridHeight}
            defaultWidth={gridWidth}
            overscanCount={2}
            rowCount={rowCount}
            rowHeight={cardRowHeight}
            style={{
              height: gridHeight,
              width: gridWidth,
            }}
          />
        ) : (
          <div className="grid min-h-80 place-items-center border border-cs-border bg-cs-panel p-8 text-center text-cs-muted">
            <div>
              <p className="text-lg font-semibold text-cs-text">No inventory items found</p>
              <p className="mt-2 text-sm">Open cases or adjust filters.</p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4" id="auto-sell"><AutoSellControl onRules={() => setShowAutoSellRules(true)} />{showAutoSellRules ? <AutoSellRulesPanel inventory={state.inventory} onAddRule={addAutoSellRule} onRemoveRule={removeAutoSellRule} onReorderRules={reorderAutoSellRules} onUpdateRule={updateAutoSellRule} rules={state.autoSellRules} /> : null}<details className="mt-3 border border-cs-border bg-cs-panel p-3"><summary className="cursor-pointer font-semibold text-cs-text">Recent Auto-Sales</summary><p className="mt-2 text-sm text-cs-muted">See which skins were sold automatically and how much cash you received.</p>{recentAutoSales.length ? <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th className="p-2">Skin</th><th className="p-2">Sale Price</th><th className="p-2">Date</th></tr></thead><tbody>{recentAutoSales.map((sale) => <tr className="border-t border-cs-border" key={sale.id}><td className="p-2">{sale.item.weapon} | {sale.item.finish}</td><td className="p-2">{formatCurrency(sale.price)}</td><td className="p-2">{new Date(sale.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div> : <p className="mt-2 text-sm text-cs-muted">No automatic sales yet.</p>}</details></div>

      <Suspense fallback={null}>
        <ItemDetailModal
          items={filteredItems}
          item={activeItem}
          onClose={() => setActiveItemId(undefined)}
          onItemChange={(item) => setActiveItemId(item.instanceId)}
          onListOnCSWear={(itemId) => navigate(`/cswear?tab=sell&item=${encodeURIComponent(itemId)}`)}
          onAddToTrophyRoom={(itemId, slotId) => assignTrophyItem(slotId, itemId)}
          onSell={sellItem}
          onToggleFavorite={toggleItemFavorite}
          onToggleLock={toggleItemLock}
          marketHistory={state.marketHistory}
          saleValue={activeItemSaleValue}
        />
      </Suspense>
    </section>
  )
}
