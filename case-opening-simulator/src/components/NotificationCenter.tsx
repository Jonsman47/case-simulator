import { Bell, Check, Gift, Megaphone, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useGame } from '../hooks/useGame'
import { getGameNotifications, getPrestigeNotificationKey, type GameNotification } from '../notifications/notificationSelectors'

export function NotificationCenter() {
  const { dispatch, state } = useGame()
  const [open, setOpen] = useState(false)
  const [clearedActions, setClearedActions] = useState<number>()
  const root = useRef<HTMLDivElement>(null)
  const notifications = getGameNotifications(state)
  const readIds = new Set(state.ui.notifications.dismissedNotificationIds ?? [])
  const unread = notifications.filter((entry) => !readIds.has(entry.id)).length
  const actions = notifications.filter((entry) => entry.kind === 'action' || entry.kind === 'claimable').length
  const badgeCount = notifications.filter((entry) => !readIds.has(entry.id) || entry.kind === 'action' || entry.kind === 'claimable').length

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); root.current?.querySelector('button')?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])

  const markRead = (entries: GameNotification[]) => {
    dispatch({ type: 'UPDATE_NOTIFICATION_STATE', notifications: {
      acknowledgedPrestigeKey: entries.some((entry) => entry.id.startsWith('prestige:')) ? getPrestigeNotificationKey(state) : state.ui.notifications.acknowledgedPrestigeKey,
      acknowledgedUpgradeIds: [...new Set([...state.ui.notifications.acknowledgedUpgradeIds, ...entries.filter((entry) => entry.id.startsWith('upgrade:')).map((entry) => entry.id.slice(8))])],
      readDropJournalEntryIds: [...new Set([...state.ui.notifications.readDropJournalEntryIds, ...entries.filter((entry) => entry.id.startsWith('journal:')).map((entry) => entry.id.slice(8))])].slice(-160),
      dismissedNotificationIds: [...new Set([...(state.ui.notifications.dismissedNotificationIds ?? []), ...entries.map((entry) => entry.id)])].slice(-512),
    } })
  }
  const dismissAll = () => { markRead(notifications); setClearedActions(actions) }
  const dismiss = (entry: GameNotification) => { markRead([entry]); setClearedActions(undefined) }

  return <div className="relative shrink-0" ref={root}>
    <button aria-expanded={open} aria-haspopup="dialog" aria-label={`Notifications, ${unread} unread, ${actions} actions available`} className="relative grid h-11 w-11 place-items-center border border-cs-border bg-cs-panel text-cs-text hover:border-rarity-special" onClick={() => { setOpen((value) => !value); setClearedActions(undefined) }} type="button"><Bell size={19} />{badgeCount > 0 ? <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rarity-covert px-1 text-[10px] text-white">{badgeCount > 99 ? '99+' : badgeCount}</span> : null}</button>
    {open ? <section aria-label="Notifications" className="absolute right-0 top-[calc(100%+0.5rem)] z-[70] w-[min(26rem,calc(100vw-1rem))] max-h-[min(32rem,calc(100dvh-6rem))] overflow-y-auto border border-cs-border bg-cs-surface p-3 text-sm text-cs-text shadow-xl" role="dialog">
      <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Notifications</h2><button className="min-h-9 border border-cs-border px-2 disabled:opacity-50" disabled={unread === 0} onClick={dismissAll} type="button">Dismiss All</button></div>
      {clearedActions !== undefined ? <p className="mt-2 text-xs text-cs-muted">All messages cleared. {clearedActions} actions still available.</p> : null}
      {notifications.length === 0 ? <p className="mt-3 text-cs-muted">You're all caught up.</p> : <ul className="mt-3 space-y-2">{notifications.slice(0, 30).map((entry) => {
        const Icon = entry.kind === 'claimable' ? Gift : entry.kind === 'action' ? Megaphone : Check
        const action = entry.kind === 'claimable' ? 'Claim Reward' : entry.id.startsWith('offer:') ? 'Review Offer' : entry.id.startsWith('business-approval:') ? 'Review Trade-Up' : 'View Details'
        return <li className="flex gap-2 border border-cs-border p-2" key={entry.id}><Icon aria-hidden="true" className="mt-0.5 shrink-0 text-rarity-special" size={17} /><div className="min-w-0 flex-1"><p className="font-medium">{entry.label}</p><Link className="mt-1 inline-block text-xs text-rarity-special underline" onClick={() => { dismiss(entry); setOpen(false) }} to={entry.path}>{action}</Link></div>{!readIds.has(entry.id) ? <button aria-label={`Dismiss ${entry.label}`} className="self-start text-cs-muted hover:text-cs-text" onClick={() => dismiss(entry)} type="button"><X size={15} /></button> : null}</li>
      })}</ul>}
    </section> : null}
  </div>
}
