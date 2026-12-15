import { Quality } from './Quality'
import { Lock, LockOpen, Sparkles, Star } from 'lucide-react'
import { memo, useEffect, useRef, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import type { SkinInstance } from '../data/models'
import { Rarity } from '../data/models'
import { formatCurrency } from '../utils/format'
import { getSkinRarityLabel, getWearLabel } from '../utils/itemLabels'
import { getSkinRarityColor } from '../data/rarities'
import { getSkinPriceConfidence } from '../data/skinPrices'
import { AppliedStickerStrip, SkinArtwork } from './SkinArtwork'
import { ItemEditionBadge } from './ItemEditionBadge'
import { isExceptionalPattern, isSpecialPattern } from '../utils/skinPatterns'
import { collectible } from '../utils/quality'
import './inventoryCard.css'

// Engraved lines in the foil vary with the paint seed. A single SVG path keeps
// the cost low even when several rows are visible in the virtualized grid.
const engravings = Array.from({ length: 32 }, (_, seed) => {
  const lean = ((seed * 7) % 17 - 8) * 4
  const offset = (seed % 7 - 3) * 8
  return Array.from({ length: 30 }, (_, i) =>
    `M${-120 + i * 12} 184 C${155 + lean - i} ${136 + offset} ${i * 13 + lean - 60} ${12 + offset} ${135 + i * 10} -32`,
  ).join('')
})

function paintLabel(item: SkinInstance) {
  const { pattern } = item
  if (pattern?.phase) return pattern.phase
  if (pattern?.fadePercentage !== undefined) return `${pattern.fadePercentage.toFixed(1)}% Fade`
  if (pattern?.name.includes('Blue Gem')) return 'Blue Gem'
  if (pattern?.bluePercentage !== undefined) return `${pattern.bluePercentage.toFixed(1)}% Blue`
  if (isSpecialPattern(item)) return pattern?.name.replace(`${item.weapon} `, '')
  return item.paintSeed === undefined ? 'Legacy' : 'Pattern'
}

export const InventoryItemCard = memo(function InventoryItemCard({
  bulkSelectMode,
  index,
  copies = 1,
  estimatedValue,
  isSelected,
  isRecent = false,
  item,
  onOpen,
  onToggleFavorite,
  onToggleLock,
  onToggleSelect,
}: {
  bulkSelectMode: boolean
  index: number
  copies?: number
  estimatedValue?: number
  isSelected: boolean
  isRecent?: boolean
  item: SkinInstance
  onOpen: (item: SkinInstance) => void
  onToggleFavorite: (itemId: string) => void
  onToggleLock: (itemId: string) => void
  onToggleSelect: (itemId: string, index: number, isRangeSelection: boolean) => void
}) {
  const rarityColor = getSkinRarityColor(item)
  const quality = collectible(item)
  const foil = quality.score >= 75 || quality.craft >= 12 || isExceptionalPattern(item) || item.rarity === Rarity.SpecialItem || item.rarity === Rarity.Contraband
  const rarity = getSkinRarityLabel(item)
  const confidence = getSkinPriceConfidence(item, item.wear, !!item.statTrak, !!item.souvenir)
  const patternTitle = item.paintSeed === undefined
    ? 'This legacy item predates paint seed tracking.'
    : `${item.pattern?.name ?? 'Standard'} · Pattern #${item.paintSeed}`
  const longPressTimerRef = useRef<number | undefined>(undefined)
  const suppressClickRef = useRef(false)

  function clearLongPressTimer() {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = undefined
    }
  }

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = undefined
      }
    }
  }, [])

  function handleCardClick(event: MouseEvent<HTMLElement>) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }

    if (bulkSelectMode || event.shiftKey) {
      onToggleSelect(item.instanceId, index, event.shiftKey)
      return
    }

    onOpen(item)
  }

  function handleSelectionClick(event: MouseEvent<HTMLInputElement>) {
    event.stopPropagation()
    onToggleSelect(item.instanceId, index, event.shiftKey)
  }

  function handleLockClick(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    onToggleLock(item.instanceId)
  }

  function handleFavoriteClick(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    onToggleFavorite(item.instanceId)
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    if ((event.target as Element).closest('button, input')) return
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') {
      return
    }

    clearLongPressTimer()
    longPressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = true
      onToggleSelect(item.instanceId, index, false)

      if (navigator.vibrate) {
        navigator.vibrate(12)
      }
    }, 520)
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    clearLongPressTimer()
    if (event.pointerType !== 'mouse') return
    const card = event.currentTarget
    const bounds = card.getBoundingClientRect()
    card.style.setProperty('--light-x', `${Math.round(100 * (event.clientX - bounds.left) / bounds.width)}%`)
    card.style.setProperty('--light-y', `${Math.round(100 * (event.clientY - bounds.top) / bounds.height)}%`)
  }

  function handleContextMenu(event: MouseEvent<HTMLElement>) {
    event.preventDefault()
    onToggleSelect(item.instanceId, index, event.shiftKey)
  }

  return (
    <article
      data-layout-card="true"
      data-testid="inventory-item-card"
      aria-label={`${item.weapon} | ${item.finish}`}
      className="collector-card"
      data-foil={foil || undefined}
      data-selected={isSelected || undefined}
      data-recent-acquisition={isRecent ? 'true' : undefined}
      onContextMenu={handleContextMenu}
      onClick={handleCardClick}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          if (bulkSelectMode) {
            onToggleSelect(item.instanceId, index, event.shiftKey)
            return
          }
          onOpen(item)
        }
      }}
      onPointerCancel={clearLongPressTimer}
      onPointerDown={handlePointerDown}
      onPointerLeave={clearLongPressTimer}
      onPointerMove={handlePointerMove}
      onPointerUp={clearLongPressTimer}
      tabIndex={0}
      title="Tap to inspect, long press to select"
      style={{ '--grade': rarityColor } as CSSProperties}
    >
      <div className="collector-stage">
        <svg className="card-etch" aria-hidden="true" viewBox="0 0 240 154" preserveAspectRatio="none">
          <path d={engravings[(item.paintSeed ?? 0) % engravings.length]} fill="none" stroke="currentColor" strokeWidth="0.8" />
        </svg>
        <div className="collector-print">
          <SkinArtwork item={item} />
        </div>
        <div className="collector-tools">
          {bulkSelectMode || isSelected ? (
            <input
              aria-label={`Select ${item.weapon} ${item.finish}`}
              checked={isSelected}
              onChange={() => undefined}
              onClick={handleSelectionClick}
              type="checkbox"
            />
          ) : item.stickerGrade ? null : <Quality item={item} rating={quality} />}
          {copies > 1 && <span className="collector-copies" title={`${copies} copies of this finish`}>×{copies}</span>}
          <button
            aria-label={item.isLocked ? 'Unlock item' : 'Lock item'}
            aria-pressed={item.isLocked}
            onClick={handleLockClick}
            title={item.isLocked ? 'Unlock item' : 'Lock item'}
            type="button"
          >
            {item.isLocked ? <Lock size={14} /> : <LockOpen size={14} />}
          </button>
          <button
            aria-label={item.isFavorited ? 'Remove favorite' : 'Favorite item'}
            aria-pressed={item.isFavorited}
            onClick={handleFavoriteClick}
            title={item.isFavorited ? 'Remove favorite' : 'Favorite item'}
            type="button"
          >
            <Star fill={item.isFavorited ? 'currentColor' : 'none'} size={14} />
          </button>
        </div>
        <div className="collector-marks">
          <AppliedStickerStrip item={item} />
          <ItemEditionBadge compact item={item} />
        </div>
      </div>
      <div className="collector-caption">
        <div className="collector-line">
          <span className="truncate" title={item.weapon}>{item.weapon}</span>
          <span title={rarity}>{rarity.replace(' Grade', '')}</span>
        </div>
        <h3 title={item.weapon+' | '+item.finish}>{item.finish}</h3>
        {item.stickerGrade ? <div className="collector-condition"><span className="truncate">{item.collections?.[0]}</span></div> : <><div className="collector-condition">
          <span>{getWearLabel(item.wear)}</span>
          <span title="Wear float">{item.floatValue.toFixed(6)}</span>
        </div>
        <div className="collector-gauge" aria-hidden="true">
          <i style={{left: `${item.floatValue * 100}%`}} />
        </div>
</>}
        <div className="collector-bottom">
          <span className="collector-pattern" data-special={isSpecialPattern(item) || undefined} title={item.stickerGrade ?? patternTitle}>
            {isSpecialPattern(item) && <Sparkles size={12}/>}
            <span className="truncate">{item.stickerGrade ? 'Unapplied' : paintLabel(item)}</span>
            {item.paintSeed !== undefined && <span>#{item.paintSeed}</span>}
          </span>
          <strong title={`Estimated Value · ${confidence === 'market' ? 'Market' : 'Fallback'}`}>
            <span aria-hidden="true">≈ </span>{formatCurrency(estimatedValue ?? item.marketValue)}
          </strong>
        </div>
      </div>
    </article>
  )
})
