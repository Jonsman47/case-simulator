import { PriceChart } from '../components/PriceChart'
import { priceHistoryForSkin } from '../market/marketSimulation'
import { Dialog } from '../stickers/Dialog'
import { getInstantProceeds } from '../marketplace/sellingFees'
import { ArrowDownWideNarrow, Search, Sparkles, Users } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { List } from 'react-window'
import { Link, useNavigate } from 'react-router-dom'
import { AssetImage } from '../components/AssetImage'
import { MarketSkinDetails } from '../components/MarketSkinDetails'
import { getSkinRarityColor } from '../data/rarities'
import { marketCatalog } from '../stickers/items'
import { useMarket } from '../hooks/useMarket'
import { useGame } from '../hooks/useGame'
import { type MarketTrendArrow } from '../market/marketSimulation'
import { getVirtualSkinSupply } from '../marketplace/virtualMarket'
import { formatCurrency } from '../utils/format'
import {
  createMarketSearchIndex,
  filterAndSortMarketRows,
  type MarketSortOption,
  type MarketSkinRow,
} from '../utils/marketRows'

const trendClasses: Record<MarketTrendArrow, string> = {
  '↑': 'text-cs-green',
  '↓': 'text-rarity-covert',
  '→': 'text-cs-muted',
}

const MARKET_ROW_HEIGHT = 68
const MARKET_LIST_MAX_HEIGHT = 640
const marketSearchIndex = createMarketSearchIndex(marketCatalog)
const marketGridColumns =
  'minmax(20rem,2fr) minmax(9rem,1fr) minmax(13rem,1fr) minmax(4rem,.35fr)'
const marketGridColumnsWithOffers = `${marketGridColumns} minmax(12rem,.75fr)`

const marketSortOptions: { label: string; value: MarketSortOption }[] = [
  { label: 'Highest maximum price', value: 'highest-maximum' },
  { label: 'Lowest minimum price', value: 'lowest-minimum' },
  { label: 'Highest minimum price', value: 'highest-minimum' },
  { label: 'Lowest maximum price', value: 'lowest-maximum' },
  { label: 'Alphabetical', value: 'alphabetical' },
]

function maximumConfidenceLabel(row: MarketSkinRow) {
  if (row.priceRange.maximumVariant.confidence === 'market-listing') return 'Listing-backed max'
  if (row.priceRange.maximumVariant.confidence === 'market') return 'Market-priced max'
  return 'Estimated max'
}

function formatTickTime(value: number) {
  if (!value) {
    return 'Waiting'
  }

  return new Date(value).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })
}

interface MarketRowProps {
  onSelect: (row: MarketSkinRow) => void
  onViewOffers: (skinId: string) => void
  rows: MarketSkinRow[]
  virtualMarketEpoch: number
  virtualMarketSeed: number
}

function MarketRow({
  ariaAttributes,
  index,
  onSelect,
  onViewOffers,
  rows,
  style,
  virtualMarketEpoch,
  virtualMarketSeed,
}: MarketRowProps & {
  ariaAttributes: {
    'aria-posinset': number
    'aria-setsize': number
    role: 'listitem'
  }
  index: number
  style: CSSProperties
}) {
  const row = rows[index]

  if (!row) {
    return null
  }

  const rarityColor = getSkinRarityColor(row.skin)
  const offerCount = getVirtualSkinSupply(row.skin, row.marketValue, virtualMarketEpoch, virtualMarketSeed)

  return (
    <div
      {...ariaAttributes}
      className={index % 2 === 0 ? 'bg-cs-surface/60' : 'bg-cs-panel'}
      style={{ ...style, display: 'grid', gridTemplateColumns: marketGridColumnsWithOffers }}
    >
      <button
        className={[
          'grid h-full min-w-0 items-center border-b border-cs-border text-left text-sm transition-colors hover:bg-rarity-special/10 focus-visible:relative focus-visible:z-10',
        ].join(' ')}
        data-testid="market-row"
        onClick={() => onSelect(row)}
        style={{ borderColor: rarityColor, gridColumn: '1 / 5', gridTemplateColumns: marketGridColumns }}
        type="button"
      >
        <div className="flex min-w-0 items-center gap-2 border-r border-cs-border px-2 py-1.5 text-cs-text">
          <AssetImage
            alt=""
            className="h-11 w-14 shrink-0 object-contain"
            draggable={false}
            src={row.skin.image}
          />
          <span translate="no" className="min-w-0 truncate">{row.skin.weapon} | {row.skin.finish}</span>
        </div>
        <div
          className="truncate border-r border-cs-border px-2 py-1.5 text-cs-text"
        >
          {row.rarityLabel}
        </div>
        <div className="min-w-0 border-r border-cs-border px-2 py-1.5">
          <div className="flex min-w-0 items-center gap-1.5 font-mono text-sm font-semibold text-cs-green">
            {row.priceRange.hasExceptionalVariant ? <Sparkles aria-hidden="true" className="shrink-0 text-rarity-special" size={14} /> : null}
            <span className="truncate">{row.skin.stickerGrade ? formatCurrency(row.marketValue) : <>{formatCurrency(row.priceRange.minimum)} – {formatCurrency(row.priceRange.maximum)}</>}</span>
          </div>
          <span className={`mt-0.5 block font-mono text-[10px] uppercase ${row.priceRange.maximumVariant.confidence === 'simulator-estimate' ? 'text-rarity-special' : 'text-cs-muted'}`}>
            {maximumConfidenceLabel(row)}
          </span>
        </div>
        <div className={`px-2 py-1.5 text-lg ${trendClasses[row.trend]}`}>
          {row.trend}
        </div>
      </button>
      <div className="grid min-w-0 place-items-center border-b border-l border-cs-border px-2 py-1.5">
        <button
          className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 border border-rarity-special/60 bg-rarity-special/10 px-2 text-center text-xs font-semibold text-rarity-special transition-colors hover:bg-rarity-special/20"
          onClick={() => onViewOffers(row.skin.id)}
          type="button"
        >
          <Users aria-hidden="true" size={14} />
          <span>View Active Listings on CSWEAR ({offerCount.toLocaleString()})</span>
        </button>
      </div>
    </div>
  )
}

export function Market() {
  const { state } = useGame()
  const navigate = useNavigate()
  const {
    lastMarketTick,
    marketTrends,
    prices,
  } = useMarket()
  const [searchQuery, setSearchQuery] = useState('')
  const [selected, setSelectedRow] = useState<MarketSkinRow>()
  const [sort, setSort] = useState<MarketSortOption>('highest-maximum')
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('')
  const deferredSearchQuery = useDeferredValue(debouncedSearchQuery)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery.trim().toLowerCase())
    }, 180)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [searchQuery])

  const rows = useMemo(() => {
    return filterAndSortMarketRows(marketSearchIndex, prices, marketTrends, deferredSearchQuery, sort)
  }, [deferredSearchQuery, marketTrends, prices, sort])
  const selectedRow = selected && (rows.find(row=>row.skin.id === selected.skin.id) ?? selected)
  const listHeight =
    rows.length === 0
      ? 0
      : Math.min(MARKET_LIST_MAX_HEIGHT, Math.max(240, rows.length * MARKET_ROW_HEIGHT))
  const rowProps = useMemo<MarketRowProps>(() => ({
    onSelect: setSelectedRow,
    onViewOffers: (skinId) => navigate(`/cswear?skin=${encodeURIComponent(skinId)}`),
    rows,
    virtualMarketEpoch: state.marketplace.virtualMarketEpoch,
    virtualMarketSeed: state.marketplace.virtualMarketSeed,
  }), [navigate, rows, state.marketplace.virtualMarketEpoch, state.marketplace.virtualMarketSeed])

  return (
    <section className="w-full border border-cs-border bg-cs-surface p-3 sm:p-5" data-onboarding-target="market-catalog">
      <div className="flex flex-col gap-4 border-l-4 border-rarity-contraband pl-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-cs-text sm:text-3xl">Price Checker</h1>
          <p className="mt-1 text-sm text-cs-muted">Look up what skins are worth.</p>
          <Link className="mt-2 inline-block text-sm text-rarity-industrial underline" to="/help?term=marketValue">How Are Prices Calculated?</Link>
          <p className="mt-2 font-mono text-xs uppercase text-cs-muted">
            Prices Updated: {formatTickTime(lastMarketTick)}
          </p>
        </div>
      </div>

      {state.activeMarketEvents?.map(event=><Link className="mt-3 block text-sm text-rarity-special" key={event.id} to={'/events?event=' + encodeURIComponent(event.id)}>
        {event.label} · {(event.totalImpact ?? 0) > 0 ? '+' : ''}{Math.round((event.totalImpact ?? 0)*100)}% on affected skins · View event
      </Link>)}
      <p className="mt-4 text-sm text-cs-muted">Compare estimated values, valid conditions and editions, and available trading listings.</p>

      <div className="mt-4 grid min-w-0 gap-2 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <label className="min-w-0 text-sm text-cs-muted"><span className="mb-1 block text-xs font-semibold text-cs-text">Search items</span><span className="flex min-h-11 min-w-0 items-center gap-3 border border-cs-border bg-cs-panel px-3 py-1.5">
          <Search size={17} className="shrink-0 text-rarity-special" />
          <input
            className="min-h-8 min-w-0 flex-1 bg-transparent text-cs-text outline-none placeholder:text-cs-muted"
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search skins, stickers or rarity"
            type="search"
            value={searchQuery}
          />
          <span className="shrink-0 font-mono text-[10px] uppercase">
            {rows.length.toLocaleString()} items
          </span>
        </span></label>
        <label className="min-w-0 text-sm text-cs-muted"><span className="mb-1 block text-xs font-semibold text-cs-text">Sort items</span><span className="flex min-h-11 min-w-0 items-center gap-2 border border-cs-border bg-cs-panel px-3">
          <ArrowDownWideNarrow aria-hidden="true" className="shrink-0 text-rarity-special" size={16} />
          <select className="min-w-0 flex-1 bg-cs-panel text-cs-text outline-none" onChange={(event) => setSort(event.target.value as MarketSortOption)} value={sort}>
            {marketSortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </span></label>
      </div>

      <div className="mt-4">
        <div className="overflow-hidden border border-cs-border bg-cs-panel">
          <div className="overflow-x-auto">
            <div className="min-w-[50rem]">
              <div
                className="grid border-b border-cs-border bg-cs-surface text-cs-muted"
                style={{ gridTemplateColumns: marketGridColumnsWithOffers }}
              >
                {['Skin preview', 'Rarity', 'Valid price range', 'Trend', 'CSWEAR supply'].map((heading) => (
                  <div
                    className="border-r border-cs-border px-2 py-1.5 font-mono text-[10px] uppercase last:border-r-0"
                    key={heading}
                  >
                    {heading}
                  </div>
                ))}
              </div>
              {rows.length > 0 ? (
                <List
                  className="bg-cs-panel"
                  defaultHeight={listHeight}
                  overscanCount={8}
                  rowComponent={MarketRow}
                  rowCount={rows.length}
                  rowHeight={MARKET_ROW_HEIGHT}
                  rowProps={rowProps}
                  style={{ height: listHeight }}
                />
              ) : (
                <div className="grid min-h-60 place-items-center border-t border-cs-border p-8 text-center text-cs-muted">
                  No market listings match this search.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {selectedRow?.skin.stickerGrade ? <Dialog label="Sticker price" className="st-small" close={()=>setSelectedRow(undefined)}><div className="st-pad"><AssetImage className="mx-auto w-36" src={selectedRow.skin.image} alt=""/><p>{selectedRow.skin.stickerGrade} · {selectedRow.skin.collections?.[0]}</p><h2>{selectedRow.skin.finish}</h2><p>Estimate {formatCurrency(prices[selectedRow.skin.id])} · Instant sale {formatCurrency(getInstantProceeds(prices[selectedRow.skin.id]))}</p><button className="mt-3 st-primary" onClick={()=>navigate("/cswear?skin="+selectedRow.skin.id)}>View CSWEAR offers</button></div></Dialog> : selectedRow ? <MarketSkinDetails currentMarketValue={selectedRow.marketValue} chart={<PriceChart className="mb-4" title="Reference Price History" skinId={selectedRow.skin.id}
          history={priceHistoryForSkin(selectedRow.skin.id, state)}/>}
        marketPriceRange={selectedRow.priceRange} onClose={() => setSelectedRow(undefined)} skin={selectedRow.skin} /> : null}
    </section>
  )
}
