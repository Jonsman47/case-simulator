import { CalendarClock, ChartCandlestick, History, RadioTower, TestTube2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useEvents } from '../hooks/useEvents'
import { useMarket } from '../hooks/useMarket'
import { useGame } from '../hooks/useGame'
import { PriceChart } from '../components/PriceChart'
import { SKIN_DEFINITIONS } from '../data/skins'
import { formatCurrency } from '../utils/format'
import { isAdminSession } from '../utils/admin'
import {
  priceHistoryForSkin,
  getMarketEventDescription,
  getMarketEventEffectSummary,
  getMarketEventName,
  type ActiveMarketEvent,
  type MarketEventLog,
} from '../market/marketSimulation'
import {
  PREDEFINED_GAME_EVENTS,
  getGameEventDescription,
  getGameEventEffectSummary,
  getGameEventName,
  type ActiveGameEvent,
  type GameEventLog,
} from '../events/eventManager'

function formatDateTime(value: number | undefined) {
  if (!value) {
    return 'Pending'
  }

  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatCountdown(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1_000))
  const days = Math.floor(totalSeconds / 86_400)
  const hours = Math.floor((totalSeconds % 86_400) / 3_600)
  const minutes = Math.floor((totalSeconds % 3_600) / 60)

  if (days > 0) {
    return `${days}d ${hours}h`
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }

  return `${minutes}m ${totalSeconds % 60}s`
}

function formatDuration(start: number | undefined, end: number | undefined) {
  if (start === undefined || end === undefined) return 'Unknown'
  const duration = end - start
  if (duration < 3_600_000 || duration % 3_600_000) return formatCountdown(duration)
  const hours = duration / 3_600_000
  return hours % 24 ? hours + (hours === 1 ? ' hour' : ' hours') : hours / 24 + (hours === 24 ? ' day' : ' days')
}

function EventImpact({event}: {event: ActiveGameEvent}) {
  const { state, caseDefinitions } = useGame()
  const market = state.activeMarketEvents.find(e=>e.id === 'game:' + event.id)
  const sample = market && SKIN_DEFINITIONS.find(s => (market.entryPrices?.[s.id] ?? 0) >= 1)
  const cases = caseDefinitions.filter(c => event.effects.specialEventCaseIds?.includes(c.id))
  return <div className="mt-3 space-y-2 text-sm">
    {cases.length > 0 && <div className="flex flex-wrap gap-2">{cases.map(c=>
      <Link key={c.id} className="rounded border border-cs-border bg-cs-panel px-3 py-2 text-rarity-special" to={'/cases?case='+c.id}>
        {c.name} · {formatCurrency(c.cost)}
      </Link>)}</div>}
    {event.effects.dropRarityMultipliers && <Link className="inline-block text-rarity-special underline" to="/cases">See live odds in Cases</Link>}
    {market && sample && <details>
      <summary className="cursor-pointer text-rarity-industrial">
        {market.affectedSkinIds?.length.toLocaleString()} skins affected · {sample.weapon} | {sample.finish} · {formatCurrency(market.entryPrices![sample.id])} before → {formatCurrency(state.marketValues[sample.id])} now
      </summary>
      <PriceChart className="mt-2" title="Reference Price History" skinId={sample.id}
        history={priceHistoryForSkin(sample.id, state)}/>
    </details>}
  </div>
}

function EventRow({
  event,
  highlighted,
  now,
  tone,
}: {
  event: ActiveGameEvent | GameEventLog
  highlighted: boolean
  now: number
  tone: 'active' | 'past' | 'upcoming'
}) {
  const toneClass =
    tone === 'active'
      ? 'border-rarity-special bg-rarity-special/10'
      : tone === 'upcoming'
        ? 'border-rarity-industrial bg-rarity-industrial/10'
        : 'border-cs-border bg-cs-panel'
  const countdownTarget = tone === 'active' ? event.endTime : event.startTime
  const countdownLabel = tone === 'active' ? 'Ends' : tone === 'upcoming' ? 'Starts' : 'Ended'

  return (
    <article className={`border p-3 ${highlighted ? 'border-cyan-400 ring-2 ring-white' : toneClass}`} id={`event-${event.id}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase text-cs-muted">
            {formatDateTime(event.startTime)} / {formatDateTime(event.endTime)}
          </p>
          <h3 className="mt-1 text-base font-semibold text-cs-text">{getGameEventName(event)}</h3>
          <p className="mt-1 text-sm text-cs-muted">{getGameEventDescription(event)}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-2">
          <span className="border border-cs-border bg-cs-bg px-2 py-1 font-mono text-[10px] uppercase text-cs-muted">
            {formatDuration(event.startTime, event.endTime)}
          </span>
          {tone !== 'past' ? (
            <span className="border border-cs-border bg-cs-bg px-2 py-1 font-mono text-[10px] uppercase text-cs-green">
              {countdownLabel} {formatCountdown(countdownTarget - now)}
            </span>
          ) : null}
        </div>
      </div>
      <p className="mt-2 border border-cs-border bg-cs-bg px-3 py-2 text-sm text-cs-text"><span className="block text-xs font-semibold uppercase text-cs-muted">How This Event Works</span>
        {getGameEventEffectSummary(event)}
      </p>
      {tone === 'active' && 'effects' in event && <EventImpact event={event}/>}
    </article>
  )
}

function EventSection({
  emptyText,
  events,
  icon,
  highlightedId,
  now,
  title,
  tone,
}: {
  emptyText: string
  events: (ActiveGameEvent | GameEventLog)[]
  icon: ReactNode
  highlightedId?: string | null
  now: number
  title: string
  tone: 'active' | 'past' | 'upcoming'
}) {
  return (
    <section className="border border-cs-border bg-cs-surface p-3">
      <div className="flex items-center gap-2">
        {icon}
        <h2 className="text-lg font-semibold text-cs-text">{title}</h2>
      </div>
      <div className="mt-3 grid gap-2">
        {events.length > 0 ? (
          events.map((event) => <EventRow event={event} highlighted={event.id === highlightedId} key={event.id} now={now} tone={tone} />)
        ) : (
          <p className="border border-cs-border bg-cs-panel px-3 py-2 text-sm text-cs-muted">
            {emptyText}
          </p>
        )}
      </div>
    </section>
  )
}

function MarketEventRow({
  event,
  highlighted,
  marketValues,
  now,
  tone,
}: {
  event: ActiveMarketEvent | MarketEventLog
  highlighted: boolean
  marketValues: Record<string, number>
  now: number
  tone: 'active' | 'past' | 'upcoming'
}) {
  const endTime = event.endTime ?? 0
  const startTime = event.startTime ?? ('startedAt' in event ? event.startedAt : 0) ?? 0
  const affectedCount = 'affectedSkinIds' in event ? event.affectedSkinIds?.length ?? 0 : 0
  const exampleId = 'affectedSkinIds' in event ? event.affectedSkinIds?.find((id) => marketValues[id] !== undefined) : undefined
  const exampleSkin = exampleId ? SKIN_DEFINITIONS.find((skin) => skin.id === exampleId) : undefined

  return (
    <article className={`min-w-0 border bg-cs-panel p-3 ${highlighted ? 'border-cyan-400 ring-2 ring-white' : 'border-cs-border'}`} id={`event-${event.id}`}>
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase text-rarity-industrial">{event.type}</p>
          <h3 className="mt-1 truncate text-base font-semibold text-cs-text">{getMarketEventName(event)}</h3>
          <p className="mt-1 text-sm text-cs-muted">{getMarketEventDescription(event)}</p>
          <p className="mt-2 border border-cs-border bg-cs-bg px-3 py-2 text-sm text-cs-text"><span className="block text-xs font-semibold uppercase text-cs-muted">How This Event Works</span>
            {getMarketEventEffectSummary(event)}
          </p>
          {exampleSkin && tone === 'active' ? <p className="mt-2 text-xs text-cs-muted">Example current market value: {exampleSkin.weapon} | {exampleSkin.finish} — {formatCurrency(marketValues[exampleSkin.id])}. Values update as market ticks run.</p> : null}
        </div>
        <div className="grid shrink-0 gap-2 text-right"><span>{formatDuration(startTime, endTime)}</span>
          {tone !== 'past' ? (
            <span className="border border-cs-border bg-cs-bg px-2 py-1 font-mono text-[10px] uppercase text-cs-green">
              {tone === 'active' ? 'Ends' : 'Starts'} {formatCountdown((tone === 'active' ? endTime : startTime) - now)}
            </span>
          ) : null}
          {affectedCount > 0 ? (
            <span className="font-mono text-[10px] uppercase text-cs-muted">
              {affectedCount.toLocaleString()} skins affected
            </span>
          ) : null}
        </div>
      </div>
    </article>
  )
}

export function MarketEvents() {
  const [params] = useSearchParams()
  const highlightedId = params.get('event')?.replace(/^game:/, '')
  const { activeEvents, eventHistory, tickEventsNow, triggerGameEvent, upcomingEvents } = useEvents()
  const { cloud, state } = useGame()
  const allMarket = useMarket()
  // Gameplay events already show their market effects in the same card.
  const standalone = (event: {id:string}) => !event.id.startsWith('game:')
  const market = {
    activeEvents: allMarket.activeEvents.filter(standalone),
    upcomingEvents: allMarket.upcomingEvents.filter(standalone),
    eventHistory: allMarket.eventHistory.filter(standalone),
  }
  const isAdminUser = isAdminSession(cloud.session)
  const [now, setNow] = useState(() => Date.now())
  const sortedUpcoming = useMemo(() => {
    return [...upcomingEvents].sort((left, right) => left.startTime - right.startTime)
  }, [upcomingEvents])
  const sortedPast = useMemo(() => {
    return [...eventHistory].sort((left, right) => right.endedAt - left.endedAt)
  }, [eventHistory])

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(Date.now()), 1_000)

    return () => window.clearInterval(intervalId)
  }, [])
  useEffect(() => {
    if (!highlightedId) return
    const timer = window.setTimeout(() => document.getElementById(`event-${highlightedId}`)?.scrollIntoView({ block: 'center' }), 0)
    return () => window.clearTimeout(timer)
  }, [highlightedId])

  return (
    <section className="w-full">
      <div className="border border-cs-border bg-cs-surface p-4 sm:p-5">
        <div className="border-l-4 border-rarity-special pl-4">
          <p className="font-mono text-xs uppercase text-rarity-special">Live Simulation</p>
          <h1 className="mt-1 text-2xl font-semibold text-cs-text sm:text-3xl">Events</h1>
          <p className="mt-2 max-w-3xl text-sm text-cs-muted">Price changes apply when an event starts. When it ends, the game removes the event’s percentage and keeps ordinary price movement. Existing asking prices stay fixed.</p>
        </div>
      </div>
      {highlightedId && ![...activeEvents, ...sortedUpcoming, ...sortedPast, ...market.activeEvents, ...market.upcomingEvents, ...market.eventHistory].some((event) => event.id === highlightedId) ? <p className="mt-3 border border-cs-border bg-cs-panel p-3 text-sm text-cs-muted">This update is no longer available, but your progress has been saved.</p> : null}

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_20rem]">
        <div className="grid content-start gap-4">
          <EventSection
            emptyText="No live gameplay events right now."
            events={activeEvents}
            icon={<RadioTower aria-hidden="true" className="text-rarity-special" size={18} />}
            highlightedId={highlightedId}
            now={now}
            title="Active"
            tone="active"
          />
          <EventSection
            emptyText="No upcoming events are scheduled yet."
            events={sortedUpcoming}
            icon={<CalendarClock aria-hidden="true" className="text-rarity-industrial" size={18} />}
            highlightedId={highlightedId}
            now={now}
            title="Upcoming"
            tone="upcoming"
          />
          <EventSection
            emptyText="Past events will appear here after they end."
            events={sortedPast}
            icon={<History aria-hidden="true" className="text-cs-muted" size={18} />}
            highlightedId={highlightedId}
            now={now}
            title="Past"
            tone="past"
          />
          {market.activeEvents.length + market.upcomingEvents.length + market.eventHistory.length > 0 && <section className="min-w-0 border border-cs-border bg-cs-surface p-3">
            <div className="flex items-center gap-2">
              <ChartCandlestick aria-hidden="true" className="text-rarity-industrial" size={18} />
              <h2 className="text-lg font-semibold text-cs-text">Market Events</h2>
            </div>
            <div className="mt-3 grid gap-2">
              {market.activeEvents.map((event) => (
                <MarketEventRow event={event} highlighted={event.id === highlightedId} key={event.id} marketValues={state.marketValues} now={now} tone="active" />
              ))}
              {market.upcomingEvents.map((event) => (
                <MarketEventRow event={event} highlighted={event.id === highlightedId} key={event.id} marketValues={state.marketValues} now={now} tone="upcoming" />
              ))}
              {market.eventHistory.slice(0, 5).map((event) => (
                <MarketEventRow event={event} highlighted={event.id === highlightedId} key={event.id} marketValues={state.marketValues} now={now} tone="past" />
              ))}
              {market.activeEvents.length === 0 && market.upcomingEvents.length === 0 ? (
                <p className="border border-cs-border bg-cs-panel px-3 py-2 text-sm text-cs-muted">
                  No market modifiers are active or scheduled.
                </p>
              ) : null}
            </div>
          </section>}
        </div>

        <aside className="grid gap-4">
          {isAdminUser ? (
          <section className="border border-cs-border bg-cs-surface p-3">
            <div className="flex items-center gap-2">
              <TestTube2 aria-hidden="true" className="text-rarity-special" size={18} />
              <h2 className="text-lg font-semibold text-cs-text">Developer Triggers</h2>
            </div>
            <p className="mt-2 text-xs text-cs-muted">
              Trigger events manually for testing save/load, costs, odds and dashboard states.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2">
              {PREDEFINED_GAME_EVENTS.map((event) => (
                <button
                  className="border border-rarity-special px-3 py-2 text-left text-sm font-semibold text-rarity-special transition-colors hover:bg-rarity-special/10"
                  key={event.type}
                  onClick={() => triggerGameEvent(event.type)}
                  type="button"
                >
                  {event.name}
                </button>
              ))}
            </div>
            <button
              className="mt-3 w-full border border-cs-border px-3 py-2 text-sm font-semibold text-cs-text transition-colors hover:bg-cs-panel"
              onClick={tickEventsNow}
              type="button"
            >
              Tick Events Now
            </button>
          </section>
          ) : null}

          <section className="border border-cs-border bg-cs-surface p-3">
            <h2 className="text-lg font-semibold text-cs-text">Event Pool</h2>
            <div className="mt-3 grid gap-2">
              {PREDEFINED_GAME_EVENTS.map((event) => (
                <div className="border border-cs-border bg-cs-panel px-3 py-2" key={event.type}>
                  <p className="font-semibold text-cs-text">{event.name} · {formatDuration(0,event.durationMs)}</p>
                  <p className="mt-1 text-xs text-cs-muted">{event.description}</p>
                  <p className="mt-2 border border-cs-border bg-cs-bg px-2 py-1 text-xs text-cs-text">
                    {event.effectSummary}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </section>
  )
}
