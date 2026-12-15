import { getInventoryFreeSlots } from '../utils/inventoryCapacity'
import { getWearLabel } from '../utils/itemLabels'
import { nanoid } from 'nanoid'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { WearCondition, type BuyOrder } from '../data/models'
import { marketCatalog } from '../stickers/items'
import { useGame } from '../hooks/useGame'
import { getOrderReservedCash, getReservedBuyOrderCash, MAX_BUY_ORDER_QUANTITY } from '../marketplace/buyOrders'
import { formatCurrency } from '../utils/format'
import { AssetImage } from './AssetImage'

const guide = [
  ['Two Ways to Buy', 'Buy Now purchases skins already listed for sale. A Buy Order waits for a matching skin at your chosen price.'],
  ['Choose Your Skin', "Search for the exact skin you want. You can also choose which condition or edition you're willing to buy."],
  ['Set Your Limit', "Choose how many copies you want and the most you'll pay for each one."],
  ['Your Money Is Reserved', "We set aside enough cash for your order. You can't spend that money elsewhere until it's used or released."],
  ['Wait for a Match', 'A simulated seller must offer a matching skin at or below your limit. Your order can fill gradually.'],
  ['Track or Cancel', 'Check My Buy Orders to see purchases, remaining quantity and reserved cash. You can cancel the unfilled part anytime.'],
] as const

export function BuyOrdersPanel({ initialSkinId }: { initialSkinId?: string }) {
  const { dispatch, state } = useGame()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [skinId, setSkinId] = useState(initialSkinId ?? '')
  const params=new URLSearchParams(window.location.search)
  const [quantity, setQuantity] = useState(params.get('qty')||'1')
  const [maximum, setMaximum] = useState(params.get('max')||'')
  const [wear, setWear] = useState<WearCondition | ''>(Object.values(WearCondition).find(w=>w===params.get('wear'))??'')
  const [edition, setEdition] = useState<'' | 'normal' | 'stattrak' | 'souvenir'>((['normal','stattrak','souvenir'] as const).find(v=>v===params.get('edition'))??'')
  const [patternId, setPatternId] = useState(params.get('seed')||'')
  const [review, setReview] = useState(false)
  const [cancelId, setCancelId] = useState('')
  const [pendingId, setPendingId] = useState('')
  const [placedId, setPlacedId] = useState('')
  const [pendingCancelId, setPendingCancelId] = useState('')
  const [cancelledAmount, setCancelledAmount] = useState<number | null>(null)
  const [guideStep, setGuideStep] = useState<number | null>(null)
  const [view, setView] = useState<'active' | 'completed' | 'cancelled'>('active')
  const [orderSearch, setOrderSearch] = useState('')
  const filteredSkins = useMemo(() => query.trim() ? marketCatalog.filter((skin) => `${skin.weapon} ${skin.finish}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 30) : marketCatalog.slice(0, 20), [query])
  const skin = marketCatalog.find((entry) => entry.id === skinId)
  const count = Number(quantity)
  const price = Number(maximum)
  const reserve = Number.isFinite(count * price) ? Math.round(count * price * 100) / 100 : 0
  const valid = Boolean(skin) && Number.isInteger(count) && count >= 1 && count <= MAX_BUY_ORDER_QUANTITY && Number.isFinite(price) && price >= .01 && price <= 1_000_000 && Math.round(price * 100) / 100 === price && reserve <= state.money && (patternId === '' || Number.isInteger(Number(patternId)) && Number(patternId) >= 0 && Number(patternId) <= 1000)
  const reserved = getReservedBuyOrderCash(state.marketplace)
  const orders = state.marketplace.buyOrders.filter((order) => (view === 'active' ? order.status === 'open' : order.status === view) && (!orderSearch || `${marketCatalog.find((entry) => entry.id === order.skinId)?.weapon} ${marketCatalog.find((entry) => entry.id === order.skinId)?.finish}`.toLowerCase().includes(orderSearch.toLowerCase())))
  useEffect(() => {
    if (pendingId && state.marketplace.buyOrders.some((order) => order.id === pendingId)) {
      const timer = setTimeout(() => { setPlacedId(pendingId); setPendingId(''); setReview(false); setView('active') }, 0)
      return () => clearTimeout(timer)
    }
  }, [pendingId, state.marketplace.buyOrders])
  useEffect(() => {
    if (pendingId && state.lastError && !state.marketplace.buyOrders.some((order) => order.id === pendingId)) {
      const timer = setTimeout(() => { setPendingId(''); setReview(false) }, 0)
      return () => clearTimeout(timer)
    }
  }, [pendingId, state.lastError, state.marketplace.buyOrders])
  useEffect(() => {
    const order = state.marketplace.buyOrders.find((entry) => entry.id === pendingCancelId)
    if (order?.status === 'cancelled') {
      const timer = setTimeout(() => { setPendingCancelId(''); setCancelledAmount((order.quantity - order.fills.length) * order.maxPriceEach) }, 0)
      return () => clearTimeout(timer)
    }
  }, [pendingCancelId, state.marketplace.buyOrders])
  return <section className="mt-4 space-y-4" aria-label="Buy Orders">
    <div className="flex items-center flex-wrap gap-3 text-sm">
      <Cash label="Available Cash" value={state.money}/><Cash label="Reserved Cash" value={reserved}/>
      <button className="ml-auto chip-btn" onClick={()=>navigate('/cswear')}>Browse Listings</button>
      <button onClick={()=>setGuideStep(0)}>Two Ways to Buy</button></div>
    <div className="order-desk">
    <section className="order-ticket">
      <h2 className="font-semibold">Create a Buy Order</h2>
      <p className="text-sm text-cs-muted">While you play, buy matching copies one at a time at or below your limit.</p>
      <label className="mt-3 block text-sm text-cs-text">Skin to Buy<input className="mt-1 w-full border border-cs-border bg-cs-panel p-2 text-cs-text" placeholder="Search skins or stickers" value={query} onChange={(event) => {setQuery(event.target.value); setSkinId('')}} /></label>
      <select className="mt-2 min-h-11 w-full border border-cs-border bg-cs-panel p-2 text-cs-text" aria-label="Skin to Buy" value={skinId} onChange={(event) => setSkinId(event.target.value)}><option value="">Choose a skin</option>{skin && !filteredSkins.some((entry) => entry.id === skin.id) ? <option value={skin.id}>{skin.weapon} | {skin.finish}</option> : null}{filteredSkins.map((entry) => <option value={entry.id} key={entry.id}>{entry.weapon} | {entry.finish}</option>)}</select>{skin ? <div className="mt-2 flex items-center gap-2 text-sm text-cs-text"><AssetImage alt="" className="h-14 w-20 object-contain" src={skin.image} />{skin.weapon} | {skin.finish}</div> : null}
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm text-cs-text">Quantity Wanted<input className="mt-1 w-full border border-cs-border bg-cs-panel p-2 text-cs-text" min="1" max={MAX_BUY_ORDER_QUANTITY} type="number" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label><label className="text-sm text-cs-text">Maximum Price Per Skin<input className="mt-1 w-full border border-cs-border bg-cs-panel p-2 text-cs-text" min="0.01" step="0.01" type="number" value={maximum} onChange={(event) => setMaximum(event.target.value)} /></label></div>
      {!skin?.stickerGrade && <details><summary className="text-sm text-cs-muted cursor-pointer">{wear?getWearLabel(wear):'Any wear'} · {edition||'Any edition'} · {patternId?'Seed '+patternId:'Any pattern'}</summary>
        <div className="grid gap-2 sm:grid-cols-2 mt-2"><label className="text-sm text-cs-text">Condition<select aria-label="Condition" className="mt-1 w-full border border-cs-border bg-cs-panel p-2 text-cs-text" value={wear} onChange={(event) => setWear(event.target.value as WearCondition | '')}><option value="">Any</option>{Object.values(WearCondition).map((value) => <option key={value} value={value}>{getWearLabel(value)}</option>)}</select></label>
<label className="text-sm text-cs-text">Edition<select aria-label="Edition" className="mt-1 w-full border border-cs-border bg-cs-panel p-2 text-cs-text" value={edition} onChange={(event) => setEdition(event.target.value as typeof edition)}><option value="">Any</option><option value="normal">Normal</option><option value="stattrak">StatTrak</option><option value="souvenir">Souvenir</option></select></label>
<label className="text-sm text-cs-text">Pattern Requirements<input className="mt-1 w-full border border-cs-border bg-cs-panel p-2 text-cs-text" placeholder="Pattern ID (optional)" min="0" max="1000" type="number" value={patternId} onChange={(event) => setPatternId(event.target.value)} /></label></div>
      </details>}
      <div className="grid gap-2 grid-cols-2"><Cash label="Cash to Reserve" value={reserve}/><Cash label="Cash left" value={state.money-reserve}/></div>
      {reserve>state.money?<p className="text-amber-300 text-sm">Reduce quantity or price to fit your available cash.</p>:null}
      <button className="prime-btn" disabled={!valid} onClick={()=>setReview(true)}>Place Buy Order</button>
      {state.lastError && <p role="alert">{state.lastError}</p>}
    </section>
    <div className="min-w-0">
    {placedId ? <div className="border border-rarity-special bg-cs-surface p-4" role="status"><h3 className="font-semibold text-cs-text">Buy Order Placed</h3><p className="text-sm text-cs-muted">Your order is active. It may fill gradually as matching skins become available.</p><button className="mt-2 min-h-10 border border-cs-border px-3 text-cs-text" onClick={() => { document.getElementById('my-buy-orders')?.scrollIntoView(); setPlacedId('') }} type="button">View My Orders</button><button className="ml-2 min-h-10 border border-cs-border px-3 text-cs-text" onClick={() => navigate('/cswear')} type="button">Continue Browsing</button></div> : null}
    {cancelledAmount !== null ? <div className="border border-rarity-special bg-cs-surface p-4" role="status"><h3 className="font-semibold text-cs-text">Buy Order Cancelled</h3><p className="text-sm text-cs-muted">Released {formatCurrency(cancelledAmount)} back to your available cash.</p></div> : null}
    <div className="border border-cs-border bg-cs-surface p-4" id="my-buy-orders"><h2 className="text-xl font-semibold text-cs-text">My Buy Orders</h2><p className="text-sm text-cs-muted">Track your active orders, purchased skins and reserved cash.</p><div className="mt-3 flex flex-wrap gap-2">{(['active', 'completed', 'cancelled'] as const).map((option) => <button className={`min-h-10 border px-3 text-sm ${view === option ? 'border-rarity-special text-rarity-special' : 'border-cs-border text-cs-text'}`} key={option} onClick={() => setView(option)} type="button">{option[0].toUpperCase() + option.slice(1)}</button>)}</div><label className="mt-3 block text-sm text-cs-text">Search Orders<input className="mt-1 w-full border border-cs-border bg-cs-panel p-2 text-cs-text" value={orderSearch} onChange={(event) => setOrderSearch(event.target.value)} /></label>{orders.length ? <div className="mt-3 grid gap-3 lg:grid-cols-2">{orders.map((order) => <OrderCard key={order.id} order={order} onCancel={() => setCancelId(order.id)} onInventory={() => navigate(`/inventory?item=${encodeURIComponent(order.fills[0]?.itemInstanceId ?? '')}`)} />)}</div> : <div className="mt-3 border border-cs-border p-3"><h3 className="font-semibold text-cs-text">No Buy Orders Yet</h3><p className="text-sm text-cs-muted">Create a Buy Order to find skins at a price you're willing to pay.</p></div>}</div>
    </div></div>
    {review ? <Dialog title="Place This Buy Order?" onCancel={() => setReview(false)}><p>You want {count} copies of {skin?.weapon} | {skin?.finish} at no more than {formatCurrency(price)} each.</p>{!skin?.stickerGrade && <><p>Only these conditions apply.</p><p>{wear?getWearLabel(wear):'Any wear'} · {edition||"Any edition"} · {patternId?"Seed "+patternId:"Any pattern"}</p></>}<p className="mt-2">We'll reserve {formatCurrency(reserve)} from your available cash. You only pay the actual price of each successful purchase.</p><p className="mt-2">Any unused reserved cash is returned when the order finishes or is cancelled.</p><button className="mt-4 min-h-11 border border-rarity-special px-4 font-semibold text-rarity-special" disabled={Boolean(pendingId) || !valid} onClick={() => { const orderId = nanoid(); setPendingId(orderId); dispatch({ type: 'CLEAR_GAME_ERROR' }); dispatch({ type: 'PLACE_BUY_ORDER', orderId, skinId, quantity: count, maxPriceEach: price, ...(skin?.stickerGrade ? {} : {wear: wear || undefined, edition: edition || undefined, patternId: patternId ? Number(patternId) : undefined}), now: Date.now() }) }} type="button">Place Buy Order</button></Dialog> : null}
    {cancelId ? <Dialog title="Cancel This Buy Order?" onCancel={() => setCancelId('')}><p>We'll stop buying more skins for this order.</p><p className="mt-2">Any skins already purchased stay in your inventory. Your unused reserved cash will become available again.</p><p className="mt-2">Already Purchased: {state.marketplace.buyOrders.find((order) => order.id === cancelId)?.fills.length ?? 0}</p><p>Cash to Release: {formatCurrency(getOrderReservedCash(state.marketplace.buyOrders.find((order) => order.id === cancelId)!))}</p><button className="mt-4 min-h-11 border border-rarity-special px-4 font-semibold text-rarity-special" onClick={() => { setPendingCancelId(cancelId); dispatch({ type: 'CANCEL_BUY_ORDER', orderId: cancelId, now: Date.now() }); setCancelId('') }} type="button">Cancel Buy Order</button></Dialog> : null}
    {guideStep !== null ? <Dialog title={guide[guideStep][0]} onCancel={() => setGuideStep(null)}><p>{guide[guideStep][1]}</p><button className="mt-4 min-h-11 border border-rarity-special px-4 text-rarity-special" onClick={() => setGuideStep(guideStep + 1 < guide.length ? guideStep + 1 : null)} type="button">{guideStep + 1 < guide.length ? 'Next' : 'Got It'}</button></Dialog> : null}
  </section>
}

function Cash({ label, value, plain = false }: { label: string; value: number; plain?: boolean }) { return <div className="border border-cs-border bg-cs-panel p-2"><p className="text-xs text-cs-muted">{label}</p><strong className="break-words text-cs-text">{plain ? value : formatCurrency(value)}</strong></div> }
function Dialog({ children, onCancel, title }: { children: React.ReactNode; onCancel: () => void; title: string }) { return <div className="fixed inset-0 z-[80] overflow-y-auto bg-black/75 p-3" role="dialog" aria-modal="true" aria-label={title}><div className="mx-auto my-6 max-w-lg border border-cs-border bg-cs-surface p-4 text-sm text-cs-muted"><h3 className="mb-2 text-xl font-semibold text-cs-text">{title}</h3>{children}<button className="mt-4 min-h-11 border border-cs-border px-4 text-cs-text" onClick={onCancel} type="button">{title === 'Cancel This Buy Order?' ? 'Keep Order' : 'Cancel'}</button></div></div> }
function OrderCard({ order, onCancel, onInventory }: { order: BuyOrder; onCancel: () => void; onInventory: () => void }) { const {state}=useGame(); const skin = marketCatalog.find((entry) => entry.id === order.skinId); const spent = order.fills.reduce((sum, fill) => sum + fill.price, 0); return <article className="min-w-0 border border-cs-border bg-cs-panel p-3"><div className="flex gap-2"><AssetImage alt="" className="h-16 w-20 shrink-0 object-contain" src={skin?.image ?? ''} /><div className="min-w-0"><h3 className="break-words font-semibold text-cs-text">{skin?.weapon} | {skin?.finish}</h3><p className="text-sm text-cs-muted">{order.fills.length} / {order.quantity} Purchased</p><progress className="w-full h-1 accent-emerald-400" value={order.fills.length} max={order.quantity}/></div></div><p className="mt-2 text-sm text-cs-muted">Maximum: {formatCurrency(order.maxPriceEach)} Each · Reserved: {formatCurrency(getOrderReservedCash(order))}</p><p className="text-sm text-cs-muted">{order.status==='open' && <span className="block">Online only · {getInventoryFreeSlots(state)<=0?'Inventory full':order.lastMatchedAt===order.createdAt?'Awaiting first check':'Waiting for matching supply or price'} · {new Date(order.lastMatchedAt).toLocaleTimeString()}</span>}Status: {order.status === 'open' && order.fills.length ? 'Partially Filled' : order.status[0].toUpperCase() + order.status.slice(1)}</p><details className="mt-2 border border-cs-border p-2"><summary className="cursor-pointer text-sm text-cs-text">View Details</summary><div className="mt-2 grid gap-1 text-sm text-cs-muted"><p>Skin: {skin?.weapon} | {skin?.finish}</p><p>Quantity Wanted: {order.quantity}</p><p>Filled: {order.fills.length}</p><p>Still Needed: {order.quantity - order.fills.length}</p><p>Maximum Price Each: {formatCurrency(order.maxPriceEach)}</p><p>Average Price Paid: {formatCurrency(order.fills.length ? spent / order.fills.length : 0)}</p><p>Reserved Cash Remaining: {formatCurrency(getOrderReservedCash(order))}</p><p>Order Status: {order.status === 'open' && order.fills.length ? 'Partially Filled' : order.status}</p>{order.fills.map((fill) => <p className="break-all" key={fill.id}>#{fill.itemInstanceId} · {formatCurrency(fill.price)}</p>)}</div></details><div className="mt-2 flex flex-wrap gap-2">{order.status === 'open' ? <button className="min-h-10 border border-cs-border px-3 text-sm text-cs-text" onClick={onCancel} type="button">Cancel Order</button> : null}{order.fills.length ? <button className="min-h-10 border border-cs-border px-3 text-sm text-cs-text" onClick={onInventory} type="button">View Purchased Skins</button> : null}</div></article> }
