import { Quality } from './Quality'
import { Lock, LockOpen, Star } from 'lucide-react'
import { memo, useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'
import type { SkinInstance } from '../data/models'
import { Rarity } from '../data/models'
import { formatCurrency } from '../utils/format'
import { getSkinRarityLabel, getWearLabel } from '../utils/itemLabels'
import { getSkinRarityColor } from '../data/rarities'
import { getSkinPriceConfidence } from '../data/skinPrices'
import { AssetImage } from './AssetImage'
import { PatternBadge } from './PatternInfo'
import { ItemEditionBadge } from './ItemEditionBadge'

const rarityStyles: Record<Rarity, { border: string }> = {
  [Rarity.Consumer]: {
    border: 'border-rarity-consumer',
  },
  [Rarity.Industrial]: {
    border: 'border-rarity-industrial',
  },
  [Rarity.MilSpec]: {
    border: 'border-rarity-mil-spec',
  },
  [Rarity.Restricted]: {
    border: 'border-rarity-restricted',
  },
  [Rarity.Classified]: {
    border: 'border-rarity-classified',
  },
  [Rarity.Covert]: {
    border: 'border-rarity-covert',
  },
  [Rarity.SpecialItem]: {
    border: 'border-rarity-special',
  },
  [Rarity.Contraband]: {
    border: 'border-rarity-contraband',
  },
}

export const InventoryItemCard = memo(function InventoryItemCard({
  bulkSelectMode,
  index,
  isDuplicateSkin,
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
  isDuplicateSkin: boolean
  isSelected: boolean
  isRecent?: boolean
  item: SkinInstance
  onOpen: (item: SkinInstance) => void
  onToggleFavorite: (itemId: string) => void
  onToggleLock: (itemId: string) => void
  onToggleSelect: (itemId: string, index: number, isRangeSelection: boolean) => void
}) {
  const styles = rarityStyles[item.rarity]
  const rarityColor = getSkinRarityColor(item)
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

  function handleContextMenu(event: MouseEvent<HTMLElement>) {
    event.preventDefault()
    onToggleSelect(item.instanceId, index, event.shiftKey)
  }

  return (
    <article
      data-layout-card="true"
      data-testid="inventory-item-card"
      className={[
        'cabinet-card relative flex h-full min-w-0 cursor-pointer touch-manipulation flex-col border bg-cs-panel p-2 outline-none transition-colors hover:bg-cs-panelMuted focus-visible:ring-2 focus-visible:ring-rarity-special ',
        styles.border,
        
        isSelected ? 'ring-2 ring-rarity-special' : '',
        isRecent && !isSelected ? 'ring-2 ring-cs-green' : '',
      ].join(' ')}
      data-recent-acquisition={isRecent ? 'true' : undefined}
      onContextMenu={handleContextMenu}
      onClick={handleCardClick}
      onKeyDown={(event) => {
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
      onPointerMove={clearLongPressTimer}
      onPointerUp={clearLongPressTimer}
      tabIndex={0}
      title="Tap to inspect, long press to select"
      style={{ borderBottomColor: rarityColor, backgroundImage: `radial-gradient(ellipse at 50% 34%, ${rarityColor}28, transparent 70%)` }}
    >
      {bulkSelectMode || isSelected ? (
        <input
          aria-label={`Select ${item.weapon} ${item.finish}`}
          checked={isSelected}
          className="absolute left-3 top-3 z-10 h-5 w-5 accent-rarity-special"
          onChange={() => undefined}
          onClick={handleSelectionClick}
          type="checkbox"
        />
      ) : null}

      <div className="flex items-center justify-between gap-1">{bulkSelectMode || isSelected ? <span/> : <Quality item={item}/>}
        <div className="flex gap-1">
          {isDuplicateSkin ? (
            <span
              className="grid h-7 place-items-center px-0.5 font-mono text-[10px] uppercase text-rarity-special"
              title="This skin has duplicate inventory copies"
            >
              ×2+
            </span>
          ) : null}
          <button
            aria-label={item.isLocked ? 'Unlock item' : 'Lock item'}
            className="grid h-7 w-7 place-items-center border border-cs-border text-cs-muted transition-colors hover:text-cs-text"
            onClick={handleLockClick}
            title={item.isLocked ? 'Unlock item' : 'Lock item'}
            type="button"
          >
            {item.isLocked ? <Lock size={14} /> : <LockOpen size={14} />}
          </button>
          <button
            aria-label={item.isFavorited ? 'Remove favorite' : 'Favorite item'}
            className={[
              'grid h-7 w-7 place-items-center border border-cs-border transition-colors hover:text-rarity-special',
              item.isFavorited ? 'text-rarity-special' : 'text-cs-muted',
            ].join(' ')}
            onClick={handleFavoriteClick}
            title={item.isFavorited ? 'Remove favorite' : 'Favorite item'}
            type="button"
          >
            <Star fill={item.isFavorited ? 'currentColor' : 'none'} size={14} />
          </button>
        </div>
      </div>

      <div className="cabinet-art">
        <AssetImage alt="" className="h-full w-full object-contain" draggable={false} src={item.image}/>
        <ItemEditionBadge compact item={item}/>
      </div>
      <h3 title={item.weapon+' | '+item.finish} className="truncate text-sm font-semibold"><span className="text-cs-muted">{item.weapon} | </span>{item.finish}</h3>
      <div className="flex flex-wrap justify-between gap-0.5 text-xs text-cs-muted"><span>{getWearLabel(item.wear)}</span><span className="font-mono">{item.floatValue.toFixed(6)}</span></div>
      <div className="truncate text-xs"><PatternBadge compact item={item}/></div>
      <div className="mt-auto flex items-center justify-between gap-1 text-xs"><span className="truncate" style={{color:rarityColor}}>{getSkinRarityLabel(item)}</span>
        <span className="whitespace-nowrap text-cs-green font-semibold" title={'Estimated Value · '+(getSkinPriceConfidence(item,item.wear,!!item.statTrak,!!item.souvenir)==='market'?'Market':'Fallback')}>≈ {formatCurrency(item.marketValue)}</span></div>
    </article>
  )
})
