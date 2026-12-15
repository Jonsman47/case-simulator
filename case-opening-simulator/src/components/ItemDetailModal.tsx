import { SkinArtwork, AppliedStickerStrip } from './SkinArtwork'
import { InspectButton } from '../stickers/InspectButton'
import { canCraft, craftPremium } from '../stickers/economy'
import { getInstantSaleQuote } from '../marketplace/marketplace'
import { getInstantProceeds } from '../marketplace/sellingFees'
import { Quality } from './Quality'
import { isSpecialPattern } from '../utils/skinPatterns'
import { ChevronLeft, ChevronRight, ListPlus, Lock, LockOpen, Star, Trophy, X } from 'lucide-react'
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type TouchEvent as ReactTouchEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { Rarity, type SkinInstance } from '../data/models'
import { getSkinRarityColor } from '../data/rarities'
import type { MarketPriceHistory } from '../market/marketSimulation'
import { formatCurrency } from '../utils/format'
import { getSkinRarityLabel, getWearLabel } from '../utils/itemLabels'
import { TROPHY_SLOT_DEFINITIONS } from '../utils/trophyRoom'
import { FloatScale } from './FloatScale'
import { PriceChart } from './PriceChart'
import { PatternBadge, PatternDetails } from './PatternInfo'
import { isExceptionalPattern } from '../utils/skinPatterns'
import { ItemEditionBadge } from './ItemEditionBadge'

export interface ItemDetailModalProps {
  item: SkinInstance | undefined
  items?: SkinInstance[]
  isOwned?: boolean
  onAddToTrophyRoom?: (itemId: string, slotId: string) => void
  onClose: () => void
  onItemChange?: (item: SkinInstance) => void
  onListOnCSWear?: (itemId: string) => void
  onSell: (itemId: string) => void
  onToggleFavorite: (itemId: string) => void
  onToggleLock: (itemId: string) => void
  marketHistory?: MarketPriceHistory
  marketValues?: Record<string, number>
}

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

const rarityStyles: Record<
  Rarity,
  {
    border: string
    chart: string
    glow: string
    label: string
    text: string
    tint: string
  }
> = {
  [Rarity.Consumer]: {
    border: 'border-rarity-consumer',
    chart: '#9ca3af',
    glow: 'rgba(156, 163, 175, 0.24)',
    label: 'border-rarity-consumer text-cs-muted',
    text: 'text-rarity-consumer',
    tint: 'bg-rarity-consumer/10',
  },
  [Rarity.Industrial]: {
    border: 'border-rarity-industrial',
    chart: '#5e98d9',
    glow: 'rgba(94, 152, 217, 0.28)',
    label: 'border-rarity-industrial text-cs-muted',
    text: 'text-rarity-industrial',
    tint: 'bg-rarity-industrial/10',
  },
  [Rarity.MilSpec]: {
    border: 'border-rarity-mil-spec',
    chart: '#4b69ff',
    glow: 'rgba(75, 105, 255, 0.3)',
    label: 'border-rarity-mil-spec text-cs-muted',
    text: 'text-rarity-mil-spec',
    tint: 'bg-rarity-mil-spec/10',
  },
  [Rarity.Restricted]: {
    border: 'border-rarity-restricted',
    chart: '#8847ff',
    glow: 'rgba(136, 71, 255, 0.3)',
    label: 'border-rarity-restricted text-cs-muted',
    text: 'text-rarity-restricted',
    tint: 'bg-rarity-restricted/10',
  },
  [Rarity.Classified]: {
    border: 'border-rarity-classified',
    chart: '#d32ce6',
    glow: 'rgba(211, 44, 230, 0.32)',
    label: 'border-rarity-classified text-cs-muted',
    text: 'text-rarity-classified',
    tint: 'bg-rarity-classified/10',
  },
  [Rarity.Covert]: {
    border: 'border-rarity-covert',
    chart: '#eb4b4b',
    glow: 'rgba(235, 75, 75, 0.32)',
    label: 'border-rarity-covert text-cs-muted',
    text: 'text-rarity-covert',
    tint: 'bg-rarity-covert/10',
  },
  [Rarity.SpecialItem]: {
    border: 'border-rarity-special',
    chart: '#ffd700',
    glow: 'rgba(255, 215, 0, 0.32)',
    label: 'border-rarity-special text-cs-muted',
    text: 'text-rarity-special',
    tint: 'bg-rarity-special/10',
  },
  [Rarity.Contraband]: {
    border: 'border-rarity-contraband',
    chart: '#e4ae39',
    glow: 'rgba(228, 174, 57, 0.34)',
    label: 'border-rarity-contraband text-cs-muted',
    text: 'text-rarity-contraband',
    tint: 'bg-rarity-contraband/10',
  },
}

function getFocusableElements(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(focusableSelector)).filter((element) => {
    return element.getAttribute('aria-hidden') !== 'true'
  })
}

function isFormControl(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLTextAreaElement
  )
}

function getAdjacentItem(
  items: SkinInstance[] | undefined,
  activeItemId: string,
  direction: -1 | 1,
) {
  if (!items || items.length < 2) {
    return undefined
  }

  const activeIndex = items.findIndex((listItem) => listItem.instanceId === activeItemId)

  if (activeIndex < 0) {
    return undefined
  }

  const nextIndex = (activeIndex + direction + items.length) % items.length

  return items[nextIndex]
}

export function ItemDetailModal({
  item,
  items,
  isOwned = true,
  onAddToTrophyRoom,
  onClose,
  onItemChange,
  onListOnCSWear,
  onSell,
  onToggleFavorite,
  onToggleLock,
  marketHistory = {},
  marketValues,
}: ItemDetailModalProps) {
  const titleId = useId()
  const descriptionId = useId()
  const modalRef = useRef<HTMLElement | null>(null)
  const saleDialogRef = useRef<HTMLElement | null>(null)
  const sellButtonRef = useRef<HTMLButtonElement | null>(null)
  const saleSubmittedRef = useRef(false)
  const pinchDistanceRef = useRef<number | undefined>(undefined)
  const previousFocusRef = useRef<Element | null>(null)
  const [confirmingSaleForItemId, setConfirmingSaleForItemId] = useState<string | undefined>()
  const [saleDialogOpenedAt, setSaleDialogOpenedAt] = useState(0)
  const isConfirmingSale = Boolean(item && confirmingSaleForItemId === item.instanceId)
  const [imageZoom, setImageZoom] = useState<{ itemId: string; scale: number } | undefined>()
  const [isTrophySelectorOpen, setIsTrophySelectorOpen] = useState(false)
  const [detailTab, setDetailTab] = useState<'overview' | 'history' | 'pattern'>('overview')
  const [selectedTrophySlot, setSelectedTrophySlot] = useState<string>(
    TROPHY_SLOT_DEFINITIONS[0].id,
  )

  const liveQuote = item && marketValues ? getInstantSaleQuote(item, marketValues) : undefined
  const estimatedValue = liveQuote?.fairMarketValue ?? item?.marketValue ?? 0
  const currentSaleValue = liveQuote?.value ?? getInstantProceeds(estimatedValue)
  const imageScale = imageZoom && imageZoom.itemId === item?.instanceId ? imageZoom.scale : 1
  const styles = item ? rarityStyles[item.rarity] : rarityStyles[Rarity.Consumer]
  const rarityColor = item ? getSkinRarityColor(item) : styles.chart
  const canMoveBetweenItems = Boolean(items && items.length > 1 && onItemChange)

  useEffect(() => {
    if (!item || !modalRef.current) {
      return undefined
    }

    previousFocusRef.current = document.activeElement
    const focusableElements = getFocusableElements(modalRef.current)
    const firstFocusable = focusableElements[0]

    if (firstFocusable) {
      firstFocusable.focus()
    } else {
      modalRef.current.focus()
    }

    return () => {
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus()
      }
    }
  }, [item])

  useEffect(() => {
    if (!item) {
      return undefined
    }

    const activeItem = item

    function handleDocumentKeyDown(event: KeyboardEvent) {
      if (document.querySelector('dialog.st-dialog[open]')) return
      if (event.key === 'Escape') {
        event.preventDefault()
        if (isConfirmingSale) {
          setConfirmingSaleForItemId(undefined)
          queueMicrotask(() => sellButtonRef.current?.focus())
        } else onClose()
        return
      }

      if (!isConfirmingSale && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        if (isFormControl(event.target)) {
          return
        }

        const nextItem = getAdjacentItem(
          items,
          activeItem.instanceId,
          event.key === 'ArrowLeft' ? -1 : 1,
        )

        if (nextItem && onItemChange) {
          event.preventDefault()
          setConfirmingSaleForItemId(undefined)
          setIsTrophySelectorOpen(false)
          onItemChange(nextItem)
        }
      }

      const focusRoot = isConfirmingSale ? saleDialogRef.current : modalRef.current
      if (event.key === 'Tab' && focusRoot) {
        const focusableElements = getFocusableElements(focusRoot)

        if (focusableElements.length === 0) {
          event.preventDefault()
          focusRoot.focus()
          return
        }

        const firstFocusable = focusableElements[0]
        const lastFocusable = focusableElements[focusableElements.length - 1]

        if (event.shiftKey && document.activeElement === firstFocusable) {
          event.preventDefault()
          lastFocusable.focus()
        } else if (!event.shiftKey && document.activeElement === lastFocusable) {
          event.preventDefault()
          firstFocusable.focus()
        }
      }
    }

    document.addEventListener('keydown', handleDocumentKeyDown)

    return () => {
      document.removeEventListener('keydown', handleDocumentKeyDown)
    }
  }, [isConfirmingSale, item, items, onClose, onItemChange])

  useEffect(() => {
    if (isConfirmingSale) saleDialogRef.current?.querySelector<HTMLElement>('button')?.focus()
  }, [isConfirmingSale])

  if (!item) {
    return null
  }

  const selectedItem = item
  const canUseItemActions = isOwned
  const lockedSaleTooltip = isOwned
    ? 'Locked items cannot be sold unless unlocked.'
    : 'Sold items are kept here as recent drop history.'

  function closeModal() {
    setConfirmingSaleForItemId(undefined)
    setIsTrophySelectorOpen(false)
    onClose()
  }

  function handleBackdropMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) {
      closeModal()
    }
  }

  function handleModalKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key === 'Enter' && event.target === event.currentTarget) {
      event.preventDefault()
    }
  }

  function handleImageTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 2) {
      return
    }

    const firstTouch = event.touches[0]
    const secondTouch = event.touches[1]

    pinchDistanceRef.current = Math.hypot(
      firstTouch.clientX - secondTouch.clientX,
      firstTouch.clientY - secondTouch.clientY,
    )
  }

  function handleImageTouchMove(event: ReactTouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 2 || !pinchDistanceRef.current) {
      return
    }

    event.preventDefault()

    const firstTouch = event.touches[0]
    const secondTouch = event.touches[1]
    const nextDistance = Math.hypot(
      firstTouch.clientX - secondTouch.clientX,
      firstTouch.clientY - secondTouch.clientY,
    )
    const scaleChange = nextDistance / pinchDistanceRef.current

    pinchDistanceRef.current = nextDistance
    setImageZoom((currentZoom) => {
      const activeItemId = item?.instanceId

      if (!activeItemId) {
        return currentZoom
      }

      const currentScale = currentZoom?.itemId === activeItemId ? currentZoom.scale : 1

      return {
        itemId: activeItemId,
        scale: Math.min(2.4, Math.max(1, currentScale * scaleChange)),
      }
    })
  }

  function handleImageTouchEnd() {
    pinchDistanceRef.current = undefined
  }

  function confirmSale() {
    if (!canUseItemActions || selectedItem.isLocked || saleSubmittedRef.current) {
      return
    }

    saleSubmittedRef.current = true
    onSell(selectedItem.instanceId)
    closeModal()
  }

  function cancelSale() {
    saleSubmittedRef.current = false
    setConfirmingSaleForItemId(undefined)
    queueMicrotask(() => sellButtonRef.current?.focus())
  }

  function assignTrophySlot() {
    if (!canUseItemActions) {
      return
    }

    onAddToTrophyRoom?.(selectedItem.instanceId, selectedTrophySlot)
    setIsTrophySelectorOpen(false)
  }

  return (
    <div
      aria-label="Item details overlay"
      className="fixed inset-0 z-[65] grid place-items-center overflow-y-auto bg-black/75 p-0 backdrop-blur-sm sm:p-4"
      data-testid="item-detail-backdrop"
      onMouseDown={handleBackdropMouseDown}
    >
      <section
        aria-describedby={descriptionId}
        inert={isConfirmingSale}
        aria-modal="true"
        aria-labelledby={titleId}
        className={[
          'relative flex h-dvh max-h-dvh w-full max-w-none flex-col overflow-hidden border bg-cs-surface p-3 text-cs-text outline-none sm:h-[calc(100dvh-2rem)] sm:max-w-5xl sm:p-4',
          styles.border,
        ].join(' ')}
        onKeyDown={handleModalKeyDown}
        ref={modalRef}
        role="dialog"
        data-onboarding-target="item-details"
        data-item-instance-id={item?.instanceId}
        style={{ boxShadow: `0 0 42px ${rarityColor}55` }}
        tabIndex={-1}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`border px-2 py-1 font-mono text-xs uppercase ${styles.label}`}
                data-onboarding-target="inspection-rarity"
                style={{
                  borderColor: rarityColor,
                }}
              >
                {getSkinRarityLabel(item)}
              </span>
              <ItemEditionBadge item={item} showRegular />
            </div>
            <h2 className="mt-3 truncate text-2xl font-semibold text-cs-text sm:text-3xl" data-onboarding-target="inspection-name" id={titleId}>
              {item.weapon} | {item.finish}
            </h2>
            <p className="sr-only" id={descriptionId}>Skin inspection and selling options</p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {canMoveBetweenItems ? (
              <>
                <button
                  aria-label="Previous inventory item"
                  className="grid h-9 w-9 place-items-center border border-cs-border text-cs-muted transition-colors hover:text-cs-text"
                  onClick={() => {
                    const nextItem = getAdjacentItem(items, item.instanceId, -1)

                    if (nextItem && onItemChange) {
                      onItemChange(nextItem)
                    }
                  }}
                  title="Previous item"
                  type="button"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  aria-label="Next inventory item"
                  className="grid h-9 w-9 place-items-center border border-cs-border text-cs-muted transition-colors hover:text-cs-text"
                  onClick={() => {
                    const nextItem = getAdjacentItem(items, item.instanceId, 1)

                    if (nextItem && onItemChange) {
                      onItemChange(nextItem)
                    }
                  }}
                  title="Next item"
                  type="button"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            ) : null}
            <button
              aria-label="Close item details"
              className="grid h-9 w-9 place-items-center border border-cs-border text-cs-muted transition-colors hover:text-cs-text"
              onClick={closeModal}
              title="Close"
              type="button"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="mt-2 flex shrink-0 gap-2 border-b border-cs-border pb-2 text-sm">{(['overview', 'history', 'pattern'] as const).filter(tab => !item.stickerGrade || tab !== 'pattern').map((nextTab) => <button aria-pressed={detailTab === nextTab} className={`min-h-9 border px-3 ${detailTab === nextTab ? 'border-rarity-special text-rarity-special' : 'border-cs-border text-cs-muted'}`} key={nextTab} onClick={() => setDetailTab(nextTab)} type="button">{nextTab === 'overview' ? 'Overview' : nextTab === 'history' ? 'Price History' : 'Pattern Details'}</button>)}</div>
        <div className="mt-2 grid min-h-0 flex-1 content-start gap-3 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)]">
          <div className="min-w-0">
            <div
              className={`grid h-[min(34dvh,16rem)] touch-none place-items-center overflow-hidden border bg-cs-surface ${styles.border}`}
              style={{ borderColor: rarityColor }}
              data-swipe-ignore="true"
              onTouchCancel={handleImageTouchEnd}
              onTouchEnd={handleImageTouchEnd}
              onTouchMove={handleImageTouchMove}
              onTouchStart={handleImageTouchStart}
            >
              <div className="h-full min-h-0 w-full p-5 transition-transform" data-testid="inspection-artwork" style={{ transform: `scale(${imageScale})` }}>
                <SkinArtwork item={item} alt={item.weapon + ' ' + item.finish}/>
              </div>
            </div>
            <InspectButton key={item.instanceId} item={item} onCrafted={onItemChange} editable={isOwned && (canCraft(item) || !!item.stickerGrade)} />
            {!!item.appliedStickers?.length && <div className="mt-2 flex items-center justify-between gap-2 text-xs text-cs-muted">
              <AppliedStickerStrip item={item} />
              <span>Craft premium <strong className="text-cs-green">+{formatCurrency(craftPremium(item))}</strong></span>
            </div>}
          </div>
          <div className="min-w-0 space-y-2">
            <div className="grid gap-2 grid-cols-2">
              <DetailStat
                onboardingTarget="inspection-value"
                label="Estimated Value"
                tone="green"
                value={formatCurrency(estimatedValue)}
              />
              <DetailStat label="Instant Sale" tone="green" value={formatCurrency(currentSaleValue)} />
            </div>
            <div className="flex gap-3 text-xs text-cs-muted"><span title="An estimate of what this skin is worth, based on its condition, edition, pattern and the game's current prices. This is not a guaranteed sale price.">ⓘ Estimated Value</span><span title="The cash you'll receive if you sell this skin immediately. You receive 85% of the current estimated value.">ⓘ Instant Sale</span></div>
            {item.stickerGrade ? <div className="rounded-lg border border-cs-border p-3 text-sm"><b>{item.stickerGrade} · {item.collections?.[0]}</b><p className="mt-1 text-cs-muted">Keep this sticker loose to trade it, or preview it on a skin. Applying it permanently uses this copy.</p></div> : <><FloatScale value={item.floatValue} wear={item.wear} />
            <Quality item={item} breakdown/>
            <div className="flex flex-wrap items-center gap-2 border border-cs-border bg-cs-panel px-3 py-2 text-sm" data-onboarding-target="inspection-pattern">{isSpecialPattern(item) && <span>Pattern: <strong>#{item.paintSeed}</strong></span>}<PatternBadge item={item} /></div></>}
          </div>

          <aside className="flex min-h-0 flex-col gap-2 lg:col-span-2">
            {detailTab === 'history' ? <><p className="text-xs text-cs-muted" title="Shows the skin's underlying market price over time. Your exact skin may be worth more or less because of its condition, edition or pattern.">Shows the skin's underlying reference price. Your exact skin may differ.</p><PriceChart
              accentColor={rarityColor}
              history={marketHistory}
              skinId={item.id}
              title="Reference Price History"
            /></> : null}

            {detailTab === 'pattern' ? <><PatternDetails estimatedValue={estimatedValue} item={item} /><p className="text-xs text-cs-muted">Instance {item.instanceId}</p></> : null}

            <div className="border border-cs-border bg-cs-panel p-2">
              <div className="grid gap-2 grid-cols-2 lg:grid-cols-5" data-onboarding-target="sale-controls">
                <button
                  aria-label={item.isLocked ? 'Unlock item' : 'Lock item'}
                  className="order-4 inline-flex min-h-11 items-center justify-center gap-2 border border-cs-border px-3 py-2 text-sm font-medium text-cs-muted transition-colors hover:text-cs-text disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={!canUseItemActions}
                  onClick={() => onToggleLock(item.instanceId)}
                  type="button"
                >
                  {item.isLocked ? <LockOpen size={16} /> : <Lock size={16} />}
                  {item.isLocked ? 'Unlock' : 'Lock'}
                </button>
                <button
                  aria-label={item.isFavorited ? 'Unfavorite item' : 'Favorite item'}
                  className={[
                    'order-3 inline-flex min-h-11 items-center justify-center gap-2 border border-cs-border px-3 py-2 text-sm font-medium transition-colors hover:text-rarity-special disabled:cursor-not-allowed disabled:opacity-50',
                    item.isFavorited ? 'text-rarity-special' : 'text-cs-muted',
                  ].join(' ')}
                  disabled={!canUseItemActions}
                  onClick={() => onToggleFavorite(item.instanceId)}
                  type="button"
                >
                  <Star fill={item.isFavorited ? 'currentColor' : 'none'} size={16} />
                  {item.isFavorited ? 'Unfavorite' : 'Favorite'}
                </button>
                <button
                  className="order-5 col-span-2 lg:col-span-1 inline-flex min-h-11 items-center justify-center gap-2 border border-rarity-special px-3 py-2 text-sm font-medium text-rarity-special transition-colors hover:bg-rarity-special/10 disabled:cursor-not-allowed disabled:border-cs-border disabled:text-cs-muted disabled:opacity-50"
                  disabled={!canUseItemActions}
                  onClick={() => setIsTrophySelectorOpen((isOpen) => !isOpen)}
                  type="button"
                >
                  <Trophy size={16} />
                  Add to Trophy Room
                </button>
                <span className="group relative order-1">
                  <button
                    data-onboarding-target="sell-instantly"
                    aria-describedby={item.isLocked || !isOwned ? 'locked-sale-tooltip' : undefined}
                    className="min-h-11 w-full border border-rarity-covert px-3 py-2 text-sm font-semibold text-rarity-covert transition-colors hover:bg-rarity-covert/10 disabled:cursor-not-allowed disabled:border-cs-border disabled:text-cs-muted disabled:opacity-60"
                    disabled={item.isLocked || !canUseItemActions}
                    onClick={() => { saleSubmittedRef.current = false; setSaleDialogOpenedAt(Date.now()); setConfirmingSaleForItemId(item.instanceId) }}
                    ref={sellButtonRef}
                    type="button"
                  >
                    Sell Instantly
                  </button>
                  {item.isLocked || !isOwned ? (
                    <span
                      className="pointer-events-none absolute bottom-full right-0 mb-2 hidden w-64 border border-cs-border bg-cs-bg px-3 py-2 text-xs text-cs-muted shadow-glow group-hover:block"
                      id="locked-sale-tooltip"
                      role="tooltip"
                    >
                      {lockedSaleTooltip}
                    </span>
                  ) : null}
                </span>
                {onListOnCSWear ? (
                  <button
                    className="order-2 inline-flex min-h-11 items-center justify-center gap-2 border border-rarity-special bg-rarity-special/10 px-3 py-2 text-sm font-semibold text-rarity-special transition-colors hover:bg-rarity-special/20 disabled:cursor-not-allowed disabled:border-cs-border disabled:bg-transparent disabled:text-cs-muted disabled:opacity-60"
                    disabled={item.isLocked || !canUseItemActions}
                    onClick={() => onListOnCSWear(item.instanceId)}
                    title="List your skin at a price you choose and wait for a simulated buyer. You receive cash only when it sells."
                    type="button"
                  >
                    <ListPlus size={16} />
                    List on CSWEAR
                  </button>
                ) : null}
              </div>

              {isTrophySelectorOpen ? (
                <div className="mt-4 border border-rarity-special bg-cs-surface p-3">
                  <label className="block text-sm text-cs-muted">
                    Trophy slot
                    <select
                      className="mt-2 w-full border border-cs-border bg-cs-panel px-3 py-2 text-cs-text outline-none focus:border-rarity-special"
                      onChange={(event) => setSelectedTrophySlot(event.target.value)}
                      value={selectedTrophySlot}
                    >
                      {TROPHY_SLOT_DEFINITIONS.map((slot) => (
                        <option key={slot.id} value={slot.id}>
                          {slot.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="mt-3 min-h-11 w-full border border-rarity-special bg-rarity-special/10 px-3 py-2 text-sm font-semibold text-rarity-special transition-colors hover:bg-rarity-special/20"
                    onClick={assignTrophySlot}
                    type="button"
                  >
                    Assign Slot
                  </button>
                </div>
              ) : null}

            </div>
          </aside>
        </div>
      </section>
      {isConfirmingSale ? (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/80 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) cancelSale() }}>
          <section aria-label="Confirm sale" aria-modal="true" className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col border border-rarity-covert bg-cs-surface text-cs-text shadow-glow sm:max-h-[calc(100dvh-3rem)]" data-testid="instant-sale-dialog" ref={saleDialogRef} role="dialog" tabIndex={-1}>
            <div className="min-h-0 overflow-y-auto p-4 sm:p-5">
              <h3 className="text-lg font-semibold">Sell this exact skin?</h3>
              <div className="mt-3 flex min-w-0 items-center gap-3 border border-cs-border bg-cs-panel p-2">
                <span className="block h-20 w-20 shrink-0"><SkinArtwork item={selectedItem} alt={selectedItem.weapon + " " + selectedItem.finish}/></span>
                <div className="min-w-0"><p className="break-words font-semibold">{selectedItem.weapon} | {selectedItem.finish}</p><p className="mt-1 text-xs text-cs-muted">{selectedItem.stickerGrade ?? getWearLabel(selectedItem.wear)} · {selectedItem.statTrak ? 'StatTrak™' : selectedItem.souvenir ? 'Souvenir' : 'Regular'}</p></div>
              </div>
              <p className="mt-3 text-sm">Cash You'll Receive: <strong className="text-cs-green">{formatCurrency(currentSaleValue)}</strong></p>
              <p className="mt-1 text-xs text-cs-muted">Instant Sell deducts 15% ({formatCurrency(estimatedValue - currentSaleValue)}) from the estimate. The sale is permanent.</p>
              {(selectedItem.instantSaleAvailableAt ?? 0) > saleDialogOpenedAt ? <p className="mt-2 text-sm text-rarity-covert">This item is still in its 24-hour instant-resale hold. The sale will be rejected.</p> : null}
              {isExceptionalPattern(selectedItem) ? <p className="mt-2 border border-rarity-special bg-rarity-special/10 p-2 text-sm text-rarity-special">Exceptional paint pattern: this manual sale is permanent.</p> : null}
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-cs-border bg-cs-surface p-3 sm:p-4" data-onboarding-target="sale-confirmation">
              <button className="min-h-11 border border-cs-border px-3 text-sm font-medium" onClick={cancelSale} type="button">Cancel</button>
              <button className="min-h-11 border border-rarity-covert bg-rarity-covert/10 px-3 text-sm font-semibold text-rarity-covert" onClick={confirmSale} type="button">Confirm Sale</button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  )
}

function DetailStat({
  label,
  onboardingTarget,
  tone = 'default',
  value,
}: {
  label: string
  onboardingTarget?: string
  tone?: 'default' | 'green'
  value: string
}) {
  return (
    <dl className="border border-cs-border bg-cs-panel px-3 py-2" data-onboarding-target={onboardingTarget}>
      <dt className="font-mono text-xs uppercase text-cs-muted">{label}</dt>
      <dd className={['mt-1 font-mono text-lg', tone === 'green' ? 'text-cs-green' : 'text-cs-text'].join(' ')}>
        {value}
      </dd>
    </dl>
  )
}
