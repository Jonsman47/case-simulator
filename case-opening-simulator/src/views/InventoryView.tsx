import { priceHistoryForSkin } from '../market/marketSimulation'
import { getCurrentItemMarketValue } from '../utils/inventory'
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
  useInventoryFilters,
} from '../hooks/useInventoryFilters'
import { getSkinCounts } from '../utils/inventoryFilters'
import { useGame } from '../hooks/useGame'
import { selectDuplicates } from '../utils/inventoryBulk'
import { formatCurrency } from '../utils/format'
import { getInventoryCapacity, getInventoryFreeSlots } from '../utils/inventoryCapacity'
import { getInstantSaleQuote } from '../marketplace/marketplace'
import { isFeatureUnlocked } from '../progression/featureUnlocks'

const ItemDetailModal = lazy(() => (
  import('../components/ItemDetailModal').then((module) => ({ default: module.ItemDetailModal }))
))

const CARD_ROW_HEIGHT_DESKTOP = 300
const CARD_ROW_HEIGHT_MOBILE = 288
const CARD_ROW_HEIGHT_LARGE_TEXT_DESKTOP = 342
const CARD_ROW_HEIGHT_LARGE_TEXT_MOBILE = 334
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
  return width >= 318 && width < 436 ? 2 : Math.max(1, Math.min(7, Math.floor(width / 218)))
}

function getCardRowHeight(width: number, largeText: boolean) {
  if (largeText) {
    return width < 520 ? CARD_ROW_HEIGHT_LARGE_TEXT_MOBILE : CARD_ROW_HEIGHT_LARGE_TEXT_DESKTOP
  }

  return width < 520 ? CARD_ROW_HEIGHT_MOBILE : CARD_ROW_HEIGHT_DESKTOP
}

interface GridCellProps {
  marketValues:Record<string,number>
  tutorialItemId?: string
  recentItemIds: Set<string>
  bulkSelectMode: boolean
  columnCount: number
  skinCounts: Map<string, number>
  items: SkinInstance[]
  onOpenItem: (item: SkinInstance) => void
  onToggleFavorite: (itemId: string) => void
  onToggleLock: (itemId: string) => void
  onToggleSelect: (itemId: string, index: number, isRangeSelection: boolean) => void
  selectedIds: Set<string>
}

function InventoryGridCell({
  marketValues,
  ariaAttributes,
  bulkSelectMode,
  columnCount,
  columnIndex,
  skinCounts,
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
          copies={skinCounts.get(item.id)}
          isSelected={selectedIds.has(item.instanceId)}
          isRecent={recentItemIds.has(item.instanceId)}
          item={item}
          estimatedValue={getCurrentItemMarketValue(item,marketValues)}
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
      const owned = new Set(state.inventory.map(item => item.instanceId))
      const recent = state.lastOpenedItems.filter((item) => owned.has(item.instanceId) && Date.now() - item.discoveredAt < 30_000 && !seen.has(item.instanceId)).map((item) => item.instanceId)
      sessionStorage.setItem(key, JSON.stringify([...seen, ...recent].slice(-100)))
      return new Set(recent)
    } catch { return new Set<string>() }
  })
  useEffect(() => {
    if (!recentItemIds.size) return
    const timer = window.setTimeout(() => setRecentItemIds(new Set()), 2_000)
    return () => window.clearTimeout(timer)
  }, [recentItemIds])
  const [moreActions,setMoreActions] = useState(false)
  const [bulkSelectMode, setBulkSelectMode] = useState(false)
  useEffect(() => {
    if (location.hash === '#auto-sell') navigate('/auto-sell', { replace: true })
  }, [location.hash, navigate])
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
  const filteredItems = useInventoryFilters(state.inventory, filters, sortCriterion, state.marketValues)
  const inventoryCapacity = getInventoryCapacity(state)
  const freeSlots = getInventoryFreeSlots(state)
  const skinCounts = useMemo(() => getSkinCounts(state.inventory), [state.inventory])
  const protectedIds = useMemo(()=>{
    const pins = new Set(state.stickerBook.page)
    const ids = new Set(Object.values(state.trophyAssignments).map(slot=>slot?.itemId))
    for (const i of state.inventory) if(pins.has(i.id)) ids.add(i.instanceId)
    return ids
  },[state.stickerBook.page,state.trophyAssignments,state.inventory])
  const duplicateQuickSelectIds = useMemo(
    () => selectDuplicates(state.inventory, state.marketValues, state.autoSellRules).filter(id=>!protectedIds.has(id)),
    [state.autoSellRules, state.inventory, state.marketValues, protectedIds],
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
      skinCounts,
      marketValues: state.marketValues,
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
      skinCounts,
      state.marketValues,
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
    setSelectedIds(new Set(filteredItems.filter((item) => !protectedIds.has(item.instanceId) && !item.isLocked && !item.isFavorited && (item.instantSaleAvailableAt ?? 0) <= Date.now() && getInstantSaleQuote(item, state.marketValues).value > 0).map((item) => item.instanceId)))
  }

  function sellSelectedItems() {
    if (selectedItems.some(item=>protectedIds.has(item.instanceId))) return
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
      <div className="stock-heading flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div className="border-l-4 border-rarity-industrial pl-4">
          <h1 className="text-2xl font-semibold text-cs-text sm:text-3xl">Inventory</h1>
          <details className="mt-2 text-sm text-cs-muted"><summary className="cursor-pointer text-cs-text">How It Works</summary><p className="mt-1">Inspect a skin to see its collectible quality. The gem rates condition, rarity, edition, pattern, value and stickers out of 100. It never sets prices. Search for a sticker name to find matching crafts.</p>
          <p className="mt-2 flex flex-wrap gap-3 text-xs text-cs-muted"><GlossaryTerm term="discovery" /><GlossaryTerm term="marketValue" /><GlossaryTerm term="wear" /></p></details>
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
            <div data-more={moreActions} className="stock-actions mt-3 grid gap-2 sm:flex sm:flex-wrap">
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
            {selectionModeActive ? 'Cancel' : 'Select items'}
          </button>
          <button className="min-h-11 border border-cs-border px-3 text-sm text-cs-text" disabled={!filteredItems.length} onClick={selectAllVisible} type="button">Select All Visible</button>
          <button className="stock-more border border-cs-border" aria-expanded={moreActions} onClick={()=>setMoreActions(!moreActions)}>{moreActions?"Less":"More"}</button>
          <button
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-cs-border px-3 py-2 text-sm font-medium text-cs-muted transition-colors hover:text-cs-text disabled:cursor-not-allowed disabled:opacity-50"
            disabled={duplicateQuickSelectIds.length === 0}
            onClick={selectDuplicateItems}
            title="Keep the strongest version and protect locked, favorite and stickered copies"
            type="button"
          >
            <Copy size={16} />
            Select duplicates
          </button>
          <button className="inline-flex min-h-10 items-center justify-center gap-2 border border-cs-border px-3 text-xs font-semibold text-cs-muted hover:border-rarity-restricted hover:text-rarity-restricted" onClick={() => navigate('/trade-ups')} type="button"><Repeat2 size={15} /> Trade-Ups</button>
          <button className="inline-flex min-h-10 items-center justify-center gap-2 border border-cs-border px-3 text-xs font-semibold text-cs-muted hover:border-rarity-special hover:text-rarity-special" onClick={() => navigate('/cswear?tab=sell')} type="button"><Tags size={15} /> List on CSWEAR</button>
          <button className="inline-flex min-h-10 items-center justify-center border border-cs-border px-3 text-xs font-semibold text-cs-muted hover:border-rarity-special hover:text-rarity-special" onClick={() => navigate('/auto-sell')} type="button">Auto-Sell</button>
            </div>
          </div>
          <div className="stock-trend"><InventoryValueChart
            currentValue={state.inventoryValue}
            history={state.inventoryValueHistory}
          /></div>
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
            protectedCount={selectedItems.filter(i=>protectedIds.has(i.instanceId)).length}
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
          marketHistory={priceHistoryForSkin(activeItem?.id, state)}
          marketValues={state.marketValues}
        />
      </Suspense>
    </section>
  )
}
