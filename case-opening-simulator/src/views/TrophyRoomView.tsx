import { AlertTriangle, Eye, Search, Share2, Sparkles, Trophy, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AssetImage } from '../components/AssetImage'
import { ItemDetailModal } from '../components/ItemDetailModal'
import { PatternBadge } from '../components/PatternInfo'
import { Rarity, type SkinInstance } from '../data/models'
import { getSkinRarityColor } from '../data/rarities'
import { useGame } from '../hooks/useGame'
import { formatCurrency } from '../utils/format'
import { getCurrentItemMarketValue } from '../utils/inventory'
import { getSkinRarityLabel, getWearLabel } from '../utils/itemLabels'
import {
  createTrophySlotDefinitions,
  getMissingTrophyAssignments,
  getTrophyCombinedValue,
  getTrophyDisplayItem,
  getTrophyInventoryItem,
  getTrophyRoomSlotCount,
  getTrophyScoreForInventory,
  type TrophySlotDefinition,
} from '../utils/trophyRoom'

const rarityStyles: Record<Rarity, { border: string }> = {
  [Rarity.Consumer]: { border: 'border-rarity-consumer' },
  [Rarity.Industrial]: { border: 'border-rarity-industrial' },
  [Rarity.MilSpec]: { border: 'border-rarity-mil-spec' },
  [Rarity.Restricted]: { border: 'border-rarity-restricted' },
  [Rarity.Classified]: { border: 'border-rarity-classified' },
  [Rarity.Covert]: { border: 'border-rarity-covert' },
  [Rarity.SpecialItem]: { border: 'border-rarity-special' },
  [Rarity.Contraband]: { border: 'border-rarity-contraband' },
}

function SummaryPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-cs-border bg-cs-panel px-3 py-2">
      <p className="font-mono text-[10px] uppercase text-cs-muted">{label}</p>
      <p className="mt-1 text-sm font-semibold text-cs-text">{value}</p>
    </div>
  )
}

function getItemSearchText(item: SkinInstance) {
  return `${item.weapon} ${item.finish} ${getSkinRarityLabel(item)} ${getWearLabel(item.wear)} ${item.pattern?.name ?? ''} ${item.paintSeed ?? ''}`.toLowerCase()
}

function TrophySlotCard({
  displayItem,
  inventoryItem,
  isMissing,
  marketValues,
  onOpenDetails,
  onRemove,
  onSelect,
  slot,
}: {
  displayItem: SkinInstance | undefined
  inventoryItem: SkinInstance | undefined
  isMissing: boolean
  marketValues: Record<string, number>
  onOpenDetails: (item: SkinInstance) => void
  onRemove: (slotId: string) => void
  onSelect: (slotId: string) => void
  slot: TrophySlotDefinition
}) {
  const rarityColor = displayItem ? getSkinRarityColor(displayItem) : undefined
  const styles = displayItem ? rarityStyles[displayItem.rarity] : undefined
  const value = displayItem ? getCurrentItemMarketValue(inventoryItem ?? displayItem, marketValues) : 0

  return (
    <article
      className={[
        'min-h-80 border bg-cs-panel p-3 transition-colors',
        styles?.border ?? 'border-cs-border',
      ].join(' ')}
      style={rarityColor ? { borderColor: rarityColor } : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase text-cs-muted">Slot {slot.index}</p>
          <h3 className="mt-1 text-sm font-semibold text-cs-text">{slot.title}</h3>
        </div>
        {isMissing ? <AlertTriangle className="text-rarity-covert" size={17} /> : null}
      </div>

      <button
        className="mt-3 grid h-28 w-full place-items-center border bg-cs-surface"
        onClick={() => onSelect(slot.id)}
        style={rarityColor ? { borderColor: rarityColor } : undefined}
        type="button"
      >
        {displayItem ? (
          <AssetImage
            alt={`${displayItem.weapon} ${displayItem.finish}`}
            className="h-24 w-24 object-contain transition-transform hover:scale-105"
            src={displayItem.image}
          />
        ) : (
          <Trophy className="text-cs-muted" size={38} />
        )}
      </button>
      {displayItem ? <div className="mt-2"><PatternBadge compact item={displayItem} /></div> : null}

      {displayItem ? (
        <div className="mt-3">
          <h4 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-cs-text">
            {displayItem.weapon} | {displayItem.finish}
          </h4>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <SummaryPill label="Value" value={formatCurrency(value)} />
            <SummaryPill label="Float" value={displayItem.floatValue.toFixed(3)} />
            <SummaryPill label="Rarity" value={getSkinRarityLabel(displayItem)} />
            <SummaryPill label="Wear" value={getWearLabel(displayItem.wear)} />
          </div>
          {isMissing ? (
            <p className="mt-2 border border-rarity-covert bg-rarity-covert/10 px-2 py-1.5 text-xs text-rarity-covert">
              Missing from inventory.
            </p>
          ) : null}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <button
              className="inline-flex min-h-10 items-center justify-center gap-1 border border-cs-border px-2 text-xs font-semibold text-cs-muted hover:text-cs-text"
              onClick={() => onOpenDetails(inventoryItem ?? displayItem)}
              type="button"
            >
              <Eye size={13} />
              View
            </button>
            <button
              className="min-h-10 border border-rarity-special px-2 text-xs font-semibold text-rarity-special hover:bg-rarity-special/10"
              onClick={() => onSelect(slot.id)}
              type="button"
            >
              Replace
            </button>
            <button
              className="inline-flex min-h-10 items-center justify-center gap-1 border border-rarity-covert px-2 text-xs font-semibold text-rarity-covert hover:bg-rarity-covert/10"
              onClick={() => onRemove(slot.id)}
              type="button"
            >
              <X size={13} />
              Remove
            </button>
          </div>
        </div>
      ) : isMissing ? (
        <div className="mt-3">
          <p className="min-h-10 text-sm font-semibold leading-5 text-rarity-covert">
            Missing from inventory.
          </p>
          <p className="mt-2 text-xs leading-5 text-cs-muted">
            This showcased item was sold, traded, or removed.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              className="min-h-10 border border-rarity-special px-2 text-xs font-semibold text-rarity-special hover:bg-rarity-special/10"
              onClick={() => onSelect(slot.id)}
              type="button"
            >
              Replace
            </button>
            <button
              className="inline-flex min-h-10 items-center justify-center gap-1 border border-rarity-covert px-2 text-xs font-semibold text-rarity-covert hover:bg-rarity-covert/10"
              onClick={() => onRemove(slot.id)}
              type="button"
            >
              <X size={13} />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          className="mt-3 min-h-10 w-full border border-rarity-special bg-rarity-special/10 px-3 text-sm font-semibold text-rarity-special hover:bg-rarity-special/20"
          onClick={() => onSelect(slot.id)}
          type="button"
        >
          Choose Skin
        </button>
      )}
    </article>
  )
}

function InventoryCandidateButton({
  item,
  onAssign,
  slotId,
}: {
  item: SkinInstance
  onAssign: (slotId: string, itemId: string) => void
  slotId: string
}) {
  const rarityColor = getSkinRarityColor(item)

  return (
    <button
      className="grid w-full grid-cols-[4rem_minmax(0,1fr)] gap-3 border bg-cs-surface p-3 text-left transition-colors hover:bg-cs-panelMuted"
      onClick={() => onAssign(slotId, item.instanceId)}
      style={{ borderColor: rarityColor }}
      type="button"
    >
      <span
        className="grid h-14 w-14 place-items-center border bg-cs-panel"
        style={{ borderColor: rarityColor }}
      >
        <AssetImage alt="" className="h-11 w-11 object-contain" src={item.image} />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-cs-text">
          {item.weapon} | {item.finish}
        </span>
        <span className="mt-1 block font-mono text-[10px] uppercase text-cs-muted">
          {getSkinRarityLabel(item)}
        </span>
        <span className="mt-1 block text-xs text-cs-muted">
          {getWearLabel(item.wear)} / {item.floatValue.toFixed(3)} / {formatCurrency(item.marketValue)}
        </span>
      </span>
    </button>
  )
}

export function TrophyRoomView() {
  const {
    assignTrophyItem,
    cloud,
    removeTrophyItem,
    sellItem,
    state,
    toggleItemFavorite,
    toggleItemLock,
  } = useGame()
  const slotDefinitions = useMemo(
    () => createTrophySlotDefinitions(getTrophyRoomSlotCount(state.learnedSkillNodeIds, state.careerUpgrades)),
    [state.careerUpgrades, state.learnedSkillNodeIds],
  )
  const [selectedSlotId, setSelectedSlotId] = useState(slotDefinitions[0]?.id ?? 'showcase_1')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [candidateId, setCandidateId] = useState('')
  const [displayNotice, setDisplayNotice] = useState(false)
  const [activeItem, setActiveItem] = useState<SkinInstance | undefined>()
  const [search, setSearch] = useState('')
  const missingAssignments = useMemo(
    () => getMissingTrophyAssignments(state.trophyAssignments, state.inventory),
    [state.inventory, state.trophyAssignments],
  )
  const trophyScore = getTrophyScoreForInventory(state.trophyAssignments, state.inventory, state.marketValues)
  const combinedValue = getTrophyCombinedValue(state.trophyAssignments, state.inventory, state.marketValues)
  const filledCount = slotDefinitions.filter((slot) => state.trophyAssignments[slot.id]).length
  const filteredInventory = useMemo(() => {
    const searchText = search.trim().toLowerCase()
    const sortedItems = [...state.inventory].sort((left, right) => {
      return right.marketValue - left.marketValue || left.floatValue - right.floatValue
    })

    return searchText ? sortedItems.filter((item) => getItemSearchText(item).includes(searchText)) : sortedItems
  }, [search, state.inventory])
  const selectedSlot = slotDefinitions.find((slot) => slot.id === selectedSlotId) ?? slotDefinitions[0]

  function assignSelectedSlot(slotId: string, itemId: string) {
    assignTrophyItem(slotId, itemId)
  }
  function openPicker(slotId: string) {
    setSelectedSlotId(slotId)
    setCandidateId('')
    setPickerOpen(true)
  }
  function displayCandidate() {
    if (!state.inventory.some((item) => item.instanceId === candidateId)) return
    assignTrophyItem(selectedSlotId, candidateId)
    setPickerOpen(false)
    setDisplayNotice(true)
  }

  return (
    <section className="w-full border border-cs-border bg-cs-surface p-5 sm:p-7">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="border-l-4 border-rarity-special pl-4">
          <h1 className="mt-1 text-2xl font-semibold text-cs-text sm:text-3xl">Trophy Room</h1>
          <p className="mt-2 max-w-2xl text-sm text-cs-muted">
            Showcase your favorite and most valuable skins.
          </p>
          <details className="mt-2 text-sm text-cs-muted"><summary className="cursor-pointer text-cs-text">How It Works</summary><p className="mt-1">Choose skins from your collection to display in your Trophy Room. Displaying a skin does not sell or consume it. Sold or traded trophies stay visible with a missing warning.</p></details>
        </div>
        <div className="min-w-0 border border-cs-border bg-cs-panel p-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <SummaryPill label="Room Score" value={String(trophyScore)} />
            <SummaryPill label="Combined Value" value={formatCurrency(combinedValue)} />
            <SummaryPill label="Filled Slots" value={`${filledCount}/${slotDefinitions.length}`} />
          </div>
          <div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-cs-border pt-3">
            <span className="min-w-0 text-xs text-cs-muted">
              {cloud.profile?.isTrophyShowcasePublic
                ? 'Your selected trophies are visible on your public profile.'
                : 'Your trophy showcase is private.'}
            </span>
            <Link
              className="inline-flex min-h-9 items-center gap-2 border border-rarity-special px-3 text-xs font-semibold text-rarity-special hover:bg-rarity-special/10"
              to={cloud.profile ? '/profile' : '/settings'}
            >
              <Share2 size={14} />
              {cloud.profile ? 'View Profile' : 'Set Up Sharing'}
            </Link>
          </div>
        </div>
      </div>

      {missingAssignments.length > 0 ? (
        <div className="mt-5 flex items-start gap-2 border border-rarity-covert bg-rarity-covert/10 p-3 text-sm text-rarity-covert">
          <AlertTriangle className="mt-0.5 shrink-0" size={17} />
          <p>{missingAssignments.length} showcased item{missingAssignments.length === 1 ? '' : 's'} no longer in inventory.</p>
        </div>
      ) : null}
      {displayNotice ? <p className="mt-4 border border-cs-green bg-cs-green/10 p-3 text-sm text-cs-text" role="status"><strong>Skin Added to Trophy Room</strong><span className="block text-cs-muted">You can change your display whenever you want.</span></p> : null}

      <div className="mt-6 grid gap-5 2xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {slotDefinitions.map((slot) => {
            const assignment = state.trophyAssignments[slot.id]
            const inventoryItem = getTrophyInventoryItem(state.trophyAssignments, state.inventory, slot.id)
            const displayItem = getTrophyDisplayItem(state.trophyAssignments, state.inventory, slot.id)
            const isMissing = Boolean(assignment && !inventoryItem)

            return (
              <TrophySlotCard
                displayItem={displayItem}
                inventoryItem={inventoryItem}
                isMissing={isMissing}
                key={slot.id}
                marketValues={state.marketValues}
                onOpenDetails={setActiveItem}
                onRemove={removeTrophyItem}
                onSelect={openPicker}
                slot={slot}
              />
            )
          })}
        </div>

        <aside className="border border-cs-border bg-cs-panel p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase text-cs-muted">Skin Selector</p>
              <h3 className="mt-1 text-xl font-semibold text-cs-text">{selectedSlot?.title ?? 'Showcase Slot'}</h3>
            </div>
            <Sparkles className="text-rarity-special" size={22} />
          </div>

          <label className="mt-4 block text-sm text-cs-muted">
            Active slot
            <select
              className="mt-2 w-full border border-cs-border bg-cs-surface px-3 py-2 text-cs-text outline-none focus:border-rarity-special"
              onChange={(event) => setSelectedSlotId(event.target.value)}
              value={selectedSlotId}
            >
              {slotDefinitions.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {slot.title}
                </option>
              ))}
            </select>
          </label>

          <label className="mt-4 block text-sm text-cs-muted">
            Search inventory
            <span className="mt-2 flex items-center gap-2 border border-cs-border bg-cs-surface px-3 py-2 focus-within:border-rarity-special">
              <Search size={16} />
              <input
                className="min-w-0 flex-1 bg-transparent text-cs-text outline-none"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Weapon, finish, rarity"
                value={search}
              />
            </span>
          </label>

          <div className="mt-4 max-h-[42rem] space-y-2 overflow-y-auto pr-1">
            {filteredInventory.length > 0 ? (
              filteredInventory.map((item) => (
                <InventoryCandidateButton
                  item={item}
                  key={item.instanceId}
                  onAssign={assignSelectedSlot}
                  slotId={selectedSlotId}
                />
              ))
            ) : (
              <div className="grid min-h-40 place-items-center border border-cs-border bg-cs-surface p-4 text-center text-sm text-cs-muted">
                No inventory items match this search.
              </div>
            )}
          </div>
        </aside>
      </div>

      <ItemDetailModal
        isOwned={activeItem ? state.inventory.some((item) => item.instanceId === activeItem.instanceId) : false}
        item={activeItem}
        items={state.inventory}
        marketHistory={state.marketHistory}
        onClose={() => setActiveItem(undefined)}
        onItemChange={setActiveItem}
        onSell={sellItem}
        onToggleFavorite={toggleItemFavorite}
        onToggleLock={toggleItemLock}
        saleValue={activeItem ? getCurrentItemMarketValue(activeItem, state.marketValues) : undefined}
      />
      {pickerOpen ? <div aria-modal="true" className="fixed inset-0 z-[90] grid place-items-center bg-black/75 p-3" role="dialog" aria-label="Choose a Skin to Display" onKeyDown={(event) => { if (event.key === 'Escape') setPickerOpen(false) }}><section className="w-full max-w-xl border border-cs-border bg-cs-surface p-4 shadow-2xl"><h2 className="text-xl font-semibold text-cs-text">Choose a Skin to Display</h2><p className="mt-1 text-sm text-cs-muted">Pick one of your eligible skins. This only changes your display — you still own the skin.</p>{state.inventory.length ? <div className="mt-4 max-h-[min(55dvh,30rem)] space-y-2 overflow-y-auto">{filteredInventory.map((item) => <button aria-pressed={candidateId === item.instanceId} className={`flex min-h-14 w-full items-center gap-3 border p-2 text-left ${candidateId === item.instanceId ? 'border-white outline outline-2 outline-cyan-400' : 'border-cs-border'}`} key={item.instanceId} onClick={() => setCandidateId(item.instanceId)} type="button"><AssetImage alt="" className="h-12 w-12 object-contain" src={item.image} /><span className="min-w-0 text-sm text-cs-text">{item.weapon} | {item.finish}<span className="block text-xs text-cs-muted">{getWearLabel(item.wear)} · {item.instanceId}</span></span></button>)}</div> : <div className="mt-4 border border-cs-border p-4 text-sm"><h3 className="font-semibold text-cs-text">No Skins Available</h3><p className="mt-1 text-cs-muted">Open cases or buy skins to build your collection. Your eligible skins will appear here.</p></div>}<div className="mt-4 flex justify-end gap-2"><button autoFocus className="min-h-10 border border-cs-border px-4 text-cs-text" onClick={() => setPickerOpen(false)} type="button">Cancel</button><button className="min-h-10 border border-rarity-special px-4 text-rarity-special disabled:opacity-40" disabled={!candidateId} onClick={displayCandidate} type="button">Display Skin</button></div></section></div> : null}
    </section>
  )
}
