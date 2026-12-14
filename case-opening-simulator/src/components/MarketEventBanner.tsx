import { CalendarClock, RadioTower, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useEvents } from '../hooks/useEvents'
import { useGame } from '../hooks/useGame'
import { useMarket } from '../hooks/useMarket'
import {
  getGameEventDescription,
  getGameEventName,
  type ActiveGameEvent,
} from '../events/eventManager'
import {
  getMarketEventDescription,
  getMarketEventName,
  type ActiveMarketEvent,
} from '../market/marketSimulation'

const dismissedBannerStorageKey = 'case-opening-simulator-dismissed-event-banners'

function readDismissedBannerIds() {
  if (typeof window === 'undefined') {
    return new Set<string>()
  }

  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(dismissedBannerStorageKey) ?? '[]')

    return new Set(Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string') : [])
  } catch {
    return new Set<string>()
  }
}

function writeDismissedBannerIds(ids: Set<string>) {
  try {
    window.sessionStorage.setItem(dismissedBannerStorageKey, JSON.stringify([...ids]))
  } catch {
    // Dismissal is a session-only preference; failing to write should not affect gameplay.
  }
}

function formatCountdown(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1_000))
  const days = Math.floor(totalSeconds / 86_400)
  const hours = Math.floor((totalSeconds % 86_400) / 3_600)
  const minutes = Math.floor((totalSeconds % 3_600) / 60)
  const seconds = totalSeconds % 60

  if (days > 0) {
    return `${days}d ${hours}h`
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }

  return `${minutes}m ${seconds}s`
}

function getSoonestEvent(events: (ActiveGameEvent | ActiveMarketEvent)[]) {
  return [...events].sort((left, right) => {
    return (left.startTime ?? 0) - (right.startTime ?? 0)
  })[0]
}

export function MarketEventBanner() {
  const { state } = useGame()
  const { activeEvents, upcomingEvents } = useEvents()
  const market = useMarket()
  const [now, setNow] = useState(() => Date.now())
  const [dismissedEventIds, setDismissedEventIds] = useState(readDismissedBannerIds)
  const featuredEvent = activeEvents[0] ?? market.activeEvents[0] ?? getSoonestEvent([
    ...upcomingEvents,
    ...market.upcomingEvents,
  ])
  const isActive = Boolean(activeEvents[0] ?? market.activeEvents[0])
  const countdownTarget = isActive ? featuredEvent?.endTime : featuredEvent?.startTime
  const countdown = countdownTarget ? formatCountdown(countdownTarget - now) : undefined
  const description = useMemo(() => {
    if (!featuredEvent) {
      return ''
    }

    return 'effects' in featuredEvent
      ? getGameEventDescription(featuredEvent)
      : getMarketEventDescription(featuredEvent)
  }, [featuredEvent])

  useEffect(() => {
    if (!featuredEvent) {
      return undefined
    }

    const intervalId = window.setInterval(() => setNow(Date.now()), 1_000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [featuredEvent])

  if (!state.settings.marketEventBannersEnabled || !featuredEvent || dismissedEventIds.has(featuredEvent.id)) {
    return null
  }

  function dismissBanner() {
    if (!featuredEvent) {
      return
    }

    setDismissedEventIds((currentIds) => {
      const nextIds = new Set(currentIds)

      nextIds.add(featuredEvent.id)
      writeDismissedBannerIds(nextIds)

      return nextIds
    })
  }

  return (
    <aside className="event-strip" title={description}>
      {isActive ? <RadioTower size={15}/> : <CalendarClock size={15}/>}
      <span className="hidden sm:inline">{isActive ? 'Live Event' : 'Upcoming Event'}</span>
      <h2 className="truncate font-semibold">{'effects' in featuredEvent ? getGameEventName(featuredEvent) : getMarketEventName(featuredEvent)}</h2>
      {countdown && <span className="hidden sm:inline">{isActive ? 'Ends' : 'Starts'} {countdown}</span>}
      <Link to="/events" className="ml-auto shrink-0 font-semibold text-rarity-special">View Events</Link>
      <button aria-label="Dismiss event popup" className="grid h-8 w-8 shrink-0 place-items-center" onClick={dismissBanner} type="button"><X size={15}/></button>
    </aside>
  )
}
