import { nanoid } from 'nanoid'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { NpcMarketListing } from '../data/models'
import { useGame } from '../hooks/useGame'
import { formatCurrency } from '../utils/format'
import { MAX_BULK_PURCHASE } from '../marketplace/buyOrders'

export function BuyAvailablePanel({ listings, skinId }: { listings: NpcMarketListing[]; skinId: string }) {
  const { dispatch, state } = useGame()
  const navigate = useNavigate()
  const [quantity, setQuantity] = useState('3')
  const [maximum, setMaximum] = useState('')
  const [review, setReview] = useState<NpcMarketListing[] | null>(null)
  const [pendingId, setPendingId] = useState('')
  const [complete, setComplete] = useState<{ count: number; total: number } | null>(null)
  const [error, setError] = useState('')
  const wanted = Math.max(1, Math.min(MAX_BULK_PURCHASE, Number(quantity) || 1))
  const maxPrice = maximum === '' ? Number.POSITIVE_INFINITY : Number(maximum)
  const eligible = useMemo(() => listings.filter((listing) => listing.askingPrice <= maxPrice).sort((a, b) => a.askingPrice - b.askingPrice || a.id.localeCompare(b.id)), [listings, maxPrice])
  const chosen = eligible.slice(0, wanted)
  const total = chosen.reduce((sum, listing) => sum + listing.askingPrice, 0)
  useEffect(() => {
    if (pendingId && state.marketplace.processedRequestIds.includes(pendingId) && review) {
      const timer = setTimeout(() => {
        setComplete({ count: review.length, total: review.reduce((sum, listing) => sum + listing.askingPrice, 0) })
        setPendingId('')
        setReview(null)
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [pendingId, review, state.marketplace.processedRequestIds])
  useEffect(() => {
    if (pendingId && state.lastError && !state.marketplace.processedRequestIds.includes(pendingId)) {
      const timer = setTimeout(() => { setError(state.lastError ?? ''); setPendingId(''); setReview(null) }, 0)
      return () => clearTimeout(timer)
    }
  }, [pendingId, state.lastError, state.marketplace.processedRequestIds])
  return <section className="mt-3 border border-cs-border bg-cs-surface p-3" aria-label="Buy Available Skins">
    <h3 className="text-lg font-semibold text-cs-text">Buy Available Skins</h3>
    <p className="text-sm text-cs-muted">Purchase matching listings that are available right now.</p>
    <div className="mt-3 grid gap-2 sm:grid-cols-3"><div className="border border-cs-border bg-cs-panel p-2 text-sm text-cs-text">Skin<br /><strong>{listings[0]?.item.weapon} | {listings[0]?.item.finish}</strong></div><label className="border border-cs-border bg-cs-panel p-2 text-sm text-cs-text">Quantity<input className="mt-1 w-full bg-cs-surface p-2 text-cs-text" min="1" max={MAX_BULK_PURCHASE} type="number" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label><label className="border border-cs-border bg-cs-panel p-2 text-sm text-cs-text">Maximum Price Per Skin<input className="mt-1 w-full bg-cs-surface p-2 text-cs-text" min="0.01" step="0.01" type="number" value={maximum} onChange={(event) => setMaximum(event.target.value)} /></label></div>
    <p className="mt-2 text-xs text-cs-muted">We'll only buy skins priced at or below your limit.</p>
    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"><Summary label="Matching Listings" value={eligible.length.toString()} /><Summary label="Skins to Buy" value={chosen.length.toString()} /><Summary label="Total Cost" value={formatCurrency(total)} /><Summary label="Cash After Purchase" value={formatCurrency(state.money - total)} /></div>
    {chosen.length < wanted ? <p className="mt-2 text-sm text-cs-amber" role="status">Only {chosen.length} matching skins are available right now.</p> : null}
    {error ? <p className="mt-2 text-sm text-cs-amber" role="alert">{error}</p> : null}
    <div className="mt-3 flex flex-wrap gap-2"><button className="min-h-11 border border-rarity-special px-4 font-semibold text-rarity-special disabled:opacity-50" disabled={chosen.length === 0 || total > state.money} onClick={() => setReview(chosen)} type="button">{chosen.length > 0 && chosen.length < wanted ? `Buy ${chosen.length} Available Skins` : 'Review Purchase'}</button>{chosen.length < wanted ? <button className="min-h-11 border border-cs-border px-4 text-cs-text" onClick={() => navigate(`/cswear?tab=orders&skin=${encodeURIComponent(skinId)}`)} type="button">Create Buy Order for {wanted - chosen.length} More</button> : null}</div>
    {complete ? <div className="mt-3 border border-rarity-special p-3" role="status"><h4 className="font-semibold text-cs-text">Purchase Complete</h4><p className="text-cs-muted">You bought {complete.count} skins for {formatCurrency(complete.total)}.</p><button className="mt-2 min-h-10 border border-cs-border px-3 text-cs-text" onClick={() => navigate('/inventory')} type="button">View in Inventory</button></div> : null}
    {review ? <div className="fixed inset-0 z-[80] overflow-y-auto bg-black/75 p-3" role="dialog" aria-modal="true" aria-label={`Buy ${review.length} Skins?`}><div className="mx-auto my-6 max-w-xl border border-cs-border bg-cs-surface p-4"><h3 className="text-xl font-semibold text-cs-text">Buy {review.length} Skins?</h3><p className="mt-2 text-cs-muted">You'll pay {formatCurrency(review.reduce((sum, listing) => sum + listing.askingPrice, 0))} for the selected listings.</p><ul className="mt-3 max-h-[45vh] space-y-2 overflow-y-auto">{review.map((listing) => <li className="border border-cs-border p-2 text-sm text-cs-text" key={listing.id}><strong>{listing.item.weapon} | {listing.item.finish}</strong><span className="ml-2">{formatCurrency(listing.askingPrice)}</span><p className="text-xs text-cs-muted">{listing.item.wear} · Float {listing.item.floatValue.toFixed(5)} · Pattern #{listing.item.paintSeed} · {listing.item.statTrak ? 'StatTrak' : listing.item.souvenir ? 'Souvenir' : 'Normal'} · {listing.seller.username}</p></li>)}</ul><div className="mt-4 flex flex-wrap gap-2"><button className="min-h-11 border border-cs-border px-4 text-cs-text" onClick={() => setReview(null)} type="button">Cancel</button><button className="min-h-11 border border-rarity-special px-4 font-semibold text-rarity-special" disabled={Boolean(pendingId)} onClick={() => { const requestId = nanoid(); setError(''); setPendingId(requestId); dispatch({ type: 'CLEAR_GAME_ERROR' }); dispatch({ type: 'BUY_MARKET_LISTINGS', listings: review.map((listing) => ({ skinId: listing.item.id, listingId: listing.id, instanceId: listing.item.instanceId, expectedPrice: listing.askingPrice })), requestId, now: Date.now() }) }} type="button">Buy {review.length} Skins</button></div></div></div> : null}
  </section>
}

function Summary({ label, value }: { label: string; value: string }) { return <div className="border border-cs-border bg-cs-panel p-2"><span className="block text-xs text-cs-muted">{label}</span><strong className="break-words text-cs-text">{value}</strong></div> }
