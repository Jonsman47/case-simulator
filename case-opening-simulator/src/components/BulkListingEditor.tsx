import { useState } from 'react'
import { useGame } from '../hooks/useGame'
import { getSellerFeeRate, getSellerProceeds } from '../marketplace/sellingFees'
import { MAX_PLAYER_MARKET_LISTINGS } from '../data/gameReducer'
import { getCurrentItemMarketValue } from '../utils/inventory'
import { formatCurrency } from '../utils/format'
import { getWearLabel } from '../utils/itemLabels'
import { AppliedStickerStrip, SkinArtwork } from './SkinArtwork'

const suggestedPrice = (value: number) => (Math.max(0.01, value * 1.03)).toFixed(2)

export function BulkListingEditor({ initialItemIds }: { initialItemIds: string[] }) {
  const { state, listItemsOnMarket } = useGame()
  const [selectedIds, setSelectedIds] = useState<string[]>(() => [...new Set(initialItemIds)])
  const [prices, setPrices] = useState<Record<string, string>>({})
  const [adjustment, setAdjustment] = useState('0')
  const [reviewing, setReviewing] = useState(false)
  const [pendingIds, setPendingIds] = useState<string[]>([])
  const [showSuccess, setShowSuccess] = useState(false)
  const [now] = useState(() => Date.now())
  const inventoryById = new Map(state.inventory.map((item) => [item.instanceId, item]))
  const selected = selectedIds.flatMap((id) => inventoryById.get(id) ?? [])
  const missing = selectedIds.length !== selected.length
  const feeRate = getSellerFeeRate(state.careerUpgrades)
  const available = Math.max(0, MAX_PLAYER_MARKET_LISTINGS - state.marketplace.playerListings.length)
  const rows = selected.map((item) => {
    const value = getCurrentItemMarketValue(item, state.marketValues)
    const price = prices[item.instanceId] ?? suggestedPrice(value)
    const amount = Number(price)
    const proceeds = getSellerProceeds(amount, state.careerUpgrades)
    return { item, value, price, amount, fee: amount - proceeds, proceeds }
  })
  const invalid = missing || rows.length === 0 || rows.length > available || rows.some(({ item, amount }) => item.isLocked || item.isFavorited || (item.instantSaleAvailableAt ?? 0) > now || !Number.isFinite(amount) || amount < 0.01)
  const total = rows.reduce((sum, row) => sum + (Number.isFinite(row.amount) ? row.amount : 0), 0)
  const fees = rows.reduce((sum, row) => sum + (Number.isFinite(row.fee) ? row.fee : 0), 0)
  const submitted = pendingIds.length > 0 && pendingIds.every((id) => state.marketplace.playerListings.some((listing) => listing.item.instanceId === id))

  function applySuggested(percent = 0) {
    setPrices(Object.fromEntries(rows.map(({ item, value }) => [item.instanceId, (Math.max(0.01, value * 1.03 * (1 + percent / 100))).toFixed(2)])))
    setReviewing(false)
  }

  function createListings() {
    if (invalid || !listItemsOnMarket) return
    setPendingIds(rows.map(({ item }) => item.instanceId))
    listItemsOnMarket(rows.map(({ item, amount }) => ({ itemId: item.instanceId, askingPrice: amount })))
    setReviewing(false)
    setShowSuccess(true)
  }

  return <section className="mt-4 border border-cs-border bg-cs-surface p-4" aria-label="List Multiple Skins">
    <h2 className="text-lg font-semibold">List Multiple Skins</h2>
    <p className="mt-1 text-sm text-cs-muted">Choose a selling price for each skin. You'll receive cash when a buyer purchases it.</p>
    {showSuccess && submitted ? <div className="mt-3 border border-cs-green p-3" role="status">Created {pendingIds.length} listings. <a className="underline" href="/cswear?tab=sell">View My Listings</a></div> : null}
    {missing && !submitted ? <div className="mt-3 text-cs-amber" role="alert">One or more selected skins are no longer in your inventory. Remove them and review again. <button className="underline" onClick={() => setSelectedIds(selected.map((item) => item.instanceId))} type="button">Remove unavailable skins</button></div> : null}
    {rows.length > available ? <p className="mt-3 text-cs-amber" role="alert">You have room for {available} more listings. Remove some skins or free up space before continuing.</p> : null}
    <div className="mt-3 flex flex-wrap items-end gap-2">
      <label className="text-sm">Add owned skin<select className="ml-2 border border-cs-border bg-cs-panel p-2" onChange={(event) => { if (event.target.value) setSelectedIds((ids) => [...ids, event.target.value]); setReviewing(false) }} value=""><option value="">Choose a skin</option>{state.inventory.filter((item) => !selectedIds.includes(item.instanceId)).map((item) => <option key={item.instanceId} value={item.instanceId}>{item.weapon} | {item.finish} · {getWearLabel(item.wear)}{item.appliedStickers?.length ? ' · Stickered ×' + item.appliedStickers.length : ''}</option>)}</select></label>
      <button className="min-h-10 border border-cs-border px-3" onClick={() => applySuggested()} type="button">Use Suggested Prices</button>
      <label className="text-sm">Adjust All Prices (%) <input className="ml-2 w-20 border border-cs-border bg-cs-panel p-2" onChange={(event) => setAdjustment(event.target.value)} type="number" value={adjustment} /></label>
      <button className="min-h-10 border border-cs-border px-3" disabled={!Number.isFinite(Number(adjustment)) || Number(adjustment) <= -100} onClick={() => applySuggested(Number(adjustment))} type="button">Adjust All Prices</button>
    </div>
    <div className="mt-3 max-h-[34rem] space-y-2 overflow-auto">{rows.map(({ item, value, price, fee, proceeds }) => <div className="grid gap-2 border border-cs-border p-2 sm:grid-cols-[5rem_minmax(0,1fr)_8rem_8rem] sm:items-center" key={item.instanceId}>
      <div>
        <div className="h-16 w-20"><SkinArtwork item={item} /></div>
        <AppliedStickerStrip item={item} />
      </div>
      <div className="text-sm"><strong>{item.weapon} | {item.finish}</strong><p className="text-cs-muted">{getWearLabel(item.wear)} · Float {item.floatValue.toFixed(5)}{item.statTrak ? ' · StatTrak' : ''}{item.souvenir ? ' · Souvenir' : ''}</p><p className="text-cs-muted">Estimated value: {formatCurrency(value)}</p>{item.isLocked || item.isFavorited ? <p className="text-cs-amber">Protected skin</p> : null}{(item.instantSaleAvailableAt ?? 0) > now ? <p className="text-cs-amber">Resale hold active</p> : null}</div>
      <label className="text-sm">Asking price<input className="mt-1 w-full border border-cs-border bg-cs-panel p-2" min="0.01" onChange={(event) => { setPrices((old) => ({ ...old, [item.instanceId]: event.target.value })); setReviewing(false) }} step="0.01" type="number" value={price} /></label>
      <div className="text-xs"><p>Seller fee: {formatCurrency(Number.isFinite(fee) ? fee : 0)} ({(feeRate * 100).toFixed(1)}%)</p><p>Cash after fees: {formatCurrency(Number.isFinite(proceeds) ? proceeds : 0)}</p><button className="mt-2 underline" onClick={() => { setSelectedIds((ids) => ids.filter((id) => id !== item.instanceId)); setReviewing(false) }} type="button">Remove Skin</button></div>
    </div>)}</div>
    <div className="mt-3 grid gap-1 text-sm sm:grid-cols-2"><p>Skins Selected: {rows.length}</p><p>Total Asking Price: {formatCurrency(total)}</p><p>Estimated Fees: {formatCurrency(fees)}</p><p>Estimated Cash After Fees: {formatCurrency(total - fees)}</p></div>
    {reviewing ? <div className="mt-3 border border-rarity-special p-3" role="alertdialog" aria-label={`Create ${rows.length} Listings?`}><h3 className="font-semibold">Create {rows.length} Listings?</h3><p className="text-sm text-cs-muted">Your skins will be listed on CSWEAR at the prices shown. They may take time to sell.</p><div className="mt-2 flex gap-2"><button className="border border-cs-border px-3 py-2" onClick={() => setReviewing(false)} type="button">Cancel</button><button className="border border-rarity-special px-3 py-2" disabled={invalid} onClick={createListings} type="button">Create {rows.length} Listings</button></div></div> : <button className="mt-3 border border-rarity-special px-4 py-2 disabled:opacity-40" disabled={invalid} onClick={() => setReviewing(true)} type="button">Review Listings</button>}
    {state.lastError ? <p className="mt-2 text-cs-amber" role="alert">{state.lastError}</p> : null}
  </section>
}
