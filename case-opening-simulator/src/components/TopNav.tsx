import { ChevronDown, LockKeyhole, Menu, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type Dispatch } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  flattenNavigationItems,
  getPrimaryNavigationItems,
  type NavigationItem,
} from '../data/navigation'
import { defaultGameState, type GameAction, type GameState } from '../data/gameState'
import { getGameNotifications, getPrestigeNotificationKey, type GameNotification, type NotificationKind } from '../notifications/notificationSelectors'
import { NotificationBadge } from './NotificationBadge'
import { getFeatureProgress } from '../progression/featureUnlocks'

const featurePaths: Record<string, string> = { '/collection-book': 'collection-book', '/quests': 'quests', '/market': 'market', '/cswear': 'cswear', '/trade-ups': 'trade-ups', '/business': 'business', '/prestige': 'prestige' }
function notificationsAtPaths(notifications: GameNotification[], paths: string[]) {
  return notifications.filter((notification) => paths.some((path) => notification.path.split('?')[0] === path))
}
function badgeKind(notifications: GameNotification[]): NotificationKind {
  const kinds = notifications.map((notification) => notification.kind)
  return kinds.includes('action') ? 'action' : kinds.includes('claimable') ? 'claimable' : 'new'
}
function lockedFeature(state: GameState, path: string) {
  const id = featurePaths[path]
  return id ? getFeatureProgress(state).find((feature) => feature.id === id && !feature.unlocked) : undefined
}

function itemMatchesPath(item: NavigationItem, pathname: string): boolean {
  if (item.end) {
    return pathname === item.path
  }

  if (pathname === item.path || pathname.startsWith(`${item.path}/`)) {
    return true
  }

  return item.items?.some((child) => itemMatchesPath(child, pathname)) ?? false
}

function getLinkClass(
  isActive: boolean,
  density: 'desktop' | 'mobile' = 'desktop',
  tone?: NavigationItem['tone'],
) {
  if (tone === 'danger') {
    return [
      'flex shrink-0 items-center border font-medium transition-colors',
      density === 'desktop' ? 'min-h-8 px-2.5 py-1 text-xs' : 'min-h-10 px-3 py-2 text-sm',
      isActive
        ? 'border-rarity-covert bg-rarity-covert/15 text-rarity-covert'
        : 'border-rarity-covert/60 text-rarity-covert hover:bg-rarity-covert/10',
    ].join(' ')
  }

  return [
    'flex min-w-0 shrink-0 items-center gap-2 whitespace-nowrap border font-medium transition-colors',
    density === 'desktop' ? 'min-h-8 px-2.5 py-1 text-xs' : 'min-h-10 px-3 py-2 text-sm',
    isActive
      ? 'border-rarity-special bg-rarity-special/10 text-rarity-special'
      : 'border-transparent text-cs-muted hover:border-cs-border hover:bg-cs-panelMuted hover:text-cs-text',
  ].join(' ')
}

function DesktopNavGroup({
  item,
  notifications,
  pathname,
  routeKey,
  state,
}: {
  item: NavigationItem
  notifications: GameNotification[]
  pathname: string
  routeKey: string
  state: GameState
}) {
  const [openPath, setOpenPath] = useState<string>()
  const isOpen = openPath === routeKey
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!isOpen) return
    const pointer = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpenPath(undefined) }
    const keyboard = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpenPath(undefined); rootRef.current?.querySelector<HTMLElement>('button')?.focus() } }
    document.addEventListener('pointerdown', pointer)
    document.addEventListener('keydown', keyboard)
    return () => { document.removeEventListener('pointerdown', pointer); document.removeEventListener('keydown', keyboard) }
  }, [isOpen])
  const isGroupActive = itemMatchesPath(item, pathname)
  const subItems = item.items ?? []
  const Icon = item.icon
  const itemNotifications = notificationsAtPaths(notifications, subItems.length > 0 ? subItems.map((child) => child.path) : [item.path])
  const count = itemNotifications.length
  const locked = lockedFeature(state, item.path)

  return (
    <div className="relative flex" ref={rootRef}>
      <NavLink
        className={({ isActive }) => getLinkClass(isActive || isGroupActive, 'desktop', item.tone)}
        end={item.end}
        onClick={() => setOpenPath(undefined)}
        to={item.path}
        data-onboarding-target={`desktop-nav-${item.path === '/' ? 'home' : item.path.slice(1)}`}
        title={locked?.description}
      >
        {Icon ? <Icon aria-hidden="true" className="shrink-0" size={15} strokeWidth={1.8} /> : null}
        <span>{item.label}</span>
        {locked ? <LockKeyhole aria-label="Locked" size={12} /> : null}
        <NotificationBadge count={count} kind={badgeKind(itemNotifications)} label={item.label} />
      </NavLink>
      {subItems.length > 0 ? <button aria-label={`Open ${item.label} menu`} aria-expanded={isOpen} aria-haspopup="menu" className="min-h-8 border border-transparent px-1 text-cs-muted hover:border-cs-border" onClick={() => setOpenPath((current) => current === routeKey ? undefined : routeKey)} type="button"><ChevronDown aria-hidden="true" size={13} /></button> : null}

      {subItems.length > 0 ? (
        <div className={`${isOpen ? 'grid' : 'hidden'} absolute left-0 top-[calc(100%+1px)] z-40 max-h-[min(32rem,calc(100dvh-7rem))] min-w-48 overflow-y-auto border border-cs-border bg-cs-surface p-1 shadow-glow`} role="menu">
          {subItems.map((subItem) => (
            <NavLink
              className={({ isActive }) => getLinkClass(isActive, 'desktop')}
              end={subItem.end}
              key={subItem.path}
              onClick={() => setOpenPath(undefined)}
              role="menuitem"
              to={subItem.path}
              data-onboarding-target={`desktop-nav-${subItem.path.slice(1)}`}
              title={lockedFeature(state, subItem.path)?.description}
            >
              <span className="min-w-0 flex-1">{subItem.label}</span>
              {lockedFeature(state, subItem.path) ? <LockKeyhole aria-label="Locked" size={12} /> : null}
              <NotificationBadge count={notificationsAtPaths(notifications, [subItem.path]).length} kind={badgeKind(notificationsAtPaths(notifications, [subItem.path]))} label={subItem.label} />
            </NavLink>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function TopNav({ isAdminUser = false, state = defaultGameState, dispatch }: { isAdminUser?: boolean; state?: GameState; dispatch?: Dispatch<GameAction> }) {
  const location = useLocation()
  const primaryItems = useMemo(() => getPrimaryNavigationItems(isAdminUser), [isAdminUser])
  const flatItems = useMemo(() => flattenNavigationItems(primaryItems), [primaryItems])
  const notifications = useMemo(() => getGameNotifications(state), [state])
  const dismissible = notifications.filter((entry) => entry.kind === 'new' || entry.kind === 'acknowledgement')
  const dismissAll = () => {
    if (!dispatch || dismissible.length === 0) return
    dispatch({ type: 'UPDATE_NOTIFICATION_STATE', notifications: {
      acknowledgedPrestigeKey: getPrestigeNotificationKey(state) ?? state.ui.notifications.acknowledgedPrestigeKey,
      acknowledgedUpgradeIds: [...new Set([...state.ui.notifications.acknowledgedUpgradeIds, ...dismissible.filter((entry) => entry.id.startsWith('upgrade:')).map((entry) => entry.id.slice(8))])],
      readDropJournalEntryIds: [...new Set([...state.ui.notifications.readDropJournalEntryIds, ...dismissible.filter((entry) => entry.id.startsWith('journal:')).map((entry) => entry.id.slice(8))])].slice(-160),
      dismissedNotificationIds: [...new Set([...(state.ui.notifications.dismissedNotificationIds ?? []), ...dismissible.map((entry) => entry.id)])].slice(-512),
    } })
  }
  const [drawerState, setDrawerState] = useState({
    isOpen: false,
    locationKey: '',
  })
  const isDrawerOpen = drawerState.isOpen && drawerState.locationKey === location.key
  const closeDrawerAndFocus = () => {
    setDrawerState((currentState) => ({ ...currentState, isOpen: false }))
    window.requestAnimationFrame(() => document.querySelector<HTMLElement>('main')?.focus())
  }
  const activeItem = useMemo(() => {
    return [...flatItems]
      .sort((left, right) => right.path.length - left.path.length)
      .find((item) => {
        return itemMatchesPath(item, location.pathname)
      }) ?? primaryItems[0]
  }, [flatItems, location.pathname, primaryItems])

  useEffect(() => {
    if (!isDrawerOpen) {
      return undefined
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setDrawerState((currentState) => ({ ...currentState, isOpen: false }))
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isDrawerOpen])

  useEffect(() => {
    const closeOnDesktop = () => {
      if (window.innerWidth >= 1024) setDrawerState((current) => ({ ...current, isOpen: false }))
    }
    window.addEventListener('resize', closeOnDesktop)
    return () => window.removeEventListener('resize', closeOnDesktop)
  }, [])

  const leftDesktopLinks = primaryItems.filter((item) => item.align !== 'right').map((item) => (
    <DesktopNavGroup item={item} key={item.path} notifications={notifications} pathname={location.pathname} routeKey={location.key} state={state} />
  ))
  const rightDesktopLinks = primaryItems.filter((item) => item.align === 'right').map((item) => (
    <DesktopNavGroup item={item} key={item.path} notifications={notifications} pathname={location.pathname} routeKey={location.key} state={state} />
  ))

  const mobileLinks = primaryItems.map((item) => (
    <div className="grid gap-1" key={item.path}>
      <NavLink
        className={({ isActive }) => getLinkClass(isActive || itemMatchesPath(item, location.pathname), 'mobile', item.tone)}
        end={item.end}
        onClick={closeDrawerAndFocus}
        to={item.path}
        data-onboarding-target={`mobile-nav-${item.path === '/' ? 'home' : item.path.slice(1)}`}
        title={lockedFeature(state, item.path)?.description}
      >
        {item.icon ? <item.icon aria-hidden="true" className="shrink-0" size={17} strokeWidth={1.8} /> : null}
        <span className="min-w-0 flex-1">{item.label}</span>
        {lockedFeature(state, item.path) ? <LockKeyhole aria-label="Locked" size={13} /> : null}
        <NotificationBadge count={notificationsAtPaths(notifications, item.items?.length ? item.items.map((child) => child.path) : [item.path]).length} kind={badgeKind(notificationsAtPaths(notifications, item.items?.length ? item.items.map((child) => child.path) : [item.path]))} label={item.label} />
      </NavLink>
      {item.items && item.items.length > 0 ? (
        <div className="ml-3 grid gap-1 border-l border-cs-border pl-2">
          {item.items.map((subItem) => (
            <NavLink
              className={({ isActive }) => getLinkClass(isActive, 'mobile')}
              end={subItem.end}
              key={subItem.path}
              onClick={closeDrawerAndFocus}
              to={subItem.path}
              data-onboarding-target={`nav-${subItem.path.slice(1)}`}
              title={lockedFeature(state, subItem.path)?.description}
            >
              <span className="min-w-0 flex-1">{subItem.label}</span>
              {lockedFeature(state, subItem.path) ? <LockKeyhole aria-label="Locked" size={13} /> : null}
              <NotificationBadge count={notificationsAtPaths(notifications, [subItem.path]).length} kind={badgeKind(notificationsAtPaths(notifications, [subItem.path]))} label={subItem.label} />
            </NavLink>
          ))}
        </div>
      ) : null}
    </div>
  ))

  return (
    <>
      <nav aria-label="Primary navigation" className="relative z-50 hidden border-b border-cs-border bg-cs-panel px-1.5 py-1 lg:block">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {leftDesktopLinks}
          <div className="ml-auto flex min-w-0 flex-wrap gap-1.5">{rightDesktopLinks}</div>
        </div>
      </nav>

      {dispatch ? <details className="relative z-40 border-b border-cs-border bg-cs-panel px-3 py-1 text-sm text-cs-text">
        <summary className="w-fit cursor-pointer font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-rarity-special">Notifications ({notifications.length})</summary>
        <div className="absolute left-2 right-2 top-full z-50 max-h-[60dvh] overflow-y-auto border border-cs-border bg-cs-surface p-3 shadow-xl sm:left-auto sm:w-[min(26rem,calc(100vw-1rem))]">
          <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Notifications</h2><button className="min-h-10 border border-cs-border px-3 disabled:opacity-50" disabled={dismissible.length === 0} onClick={dismissAll} type="button">Dismiss All</button></div>
          {notifications.length === 0 ? <div className="mt-3"><p className="font-semibold">You're All Caught Up</p><p className="text-cs-muted">No new notifications right now.</p></div> : <ul className="mt-2 space-y-1">{notifications.slice(0, 30).map((notification) => <li key={notification.id}><NavLink className="block border border-cs-border p-2 hover:border-rarity-special focus-visible:outline focus-visible:outline-2 focus-visible:outline-rarity-special" to={notification.path}>{notification.label}<span className="ml-2 text-xs text-rarity-special">View Details</span>{notification.kind === 'action' || notification.kind === 'claimable' ? <span className="block text-xs text-cs-muted">This notification stays until its action is complete.</span> : null}</NavLink></li>)}</ul>}
        </div>
      </details> : null}

      <div className="border-b border-cs-border bg-cs-panel p-2 lg:hidden">
        <button
          data-onboarding-target="mobile-menu"
          aria-label={
            isDrawerOpen
              ? 'Close navigation menu'
              : `Open navigation menu, current screen ${activeItem.label}`
          }
          aria-controls="mobile-navigation-drawer"
          aria-expanded={isDrawerOpen}
          className="flex min-h-11 w-full items-center justify-between border border-cs-border bg-cs-surface px-3 py-2 text-left text-cs-text transition-colors hover:border-rarity-special"
          onClick={() =>
            setDrawerState((currentState) => ({
              isOpen: !(currentState.isOpen && currentState.locationKey === location.key),
              locationKey: location.key,
            }))
          }
          type="button"
        >
          <span className="flex min-w-0 items-center gap-3">
            {activeItem.icon ? <activeItem.icon aria-hidden="true" className="shrink-0 text-rarity-special" size={18} /> : null}
            <span className="min-w-0">
            <span className="block font-mono text-[10px] uppercase text-cs-muted">Menu</span>
            <span className="block truncate text-sm font-semibold">{activeItem.label}</span>
            </span>
          </span>
          {isDrawerOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {isDrawerOpen ? (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden">
          <div
            aria-label="Primary navigation"
            aria-modal="true"
            className="flex h-dvh w-[min(22rem,88vw)] flex-col border-r border-cs-border bg-cs-surface p-3 shadow-glow"
            id="mobile-navigation-drawer"
            role="dialog"
          >
            <div className="flex items-center justify-between border-b border-cs-border pb-3">
              <div>
                <p className="font-mono text-xs uppercase text-rarity-special">Navigate</p>
                <p className="mt-1 text-sm text-cs-muted">Choose a compact section</p>
              </div>
              <button
                aria-label="Close navigation"
                className="grid h-11 w-11 place-items-center border border-cs-border text-cs-muted transition-colors hover:text-cs-text"
                onClick={() => setDrawerState((currentState) => ({ ...currentState, isOpen: false }))}
                type="button"
              >
                <X size={20} />
              </button>
            </div>
            <nav aria-label="Mobile primary navigation" className="mt-3 grid gap-2 overflow-y-auto pb-4">
              {mobileLinks}
            </nav>
          </div>
        </div>
      ) : null}
    </>
  )
}
