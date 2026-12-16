import { stickerBadgeUrl } from '../stickers/fallbackArt'
import { memo, useState } from 'react'
import type { SkinInstance } from '../data/models'
import { appliedArt, stickerWidth } from '../utils/stickerArt'
import { AssetImage } from './AssetImage'
import './skinArtwork.css'

type Side = 'front' | 'back'

// The supplied renders have different amounts of transparent padding. Measure
// the silhouette once per source so positions stay anchored at every card size.
const boundsByUrl = new Map<string, ReturnType<typeof measure>>()

function measure(image: HTMLImageElement) {
  const { naturalWidth: width, naturalHeight: height } = image
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx || !width || !height) return
  try {
    ctx.drawImage(image, 0, 0)
    const data = ctx.getImageData(0, 0, width, height).data
    let left = width, top = height, right = 0, bottom = 0
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] < 32) continue
        left = Math.min(left, x)
        top = Math.min(top, y)
        right = Math.max(right, x + 1)
        bottom = Math.max(bottom, y + 1)
      }
    }
    if (left >= right || top >= bottom) return
    return { width, height, left, top, w: right - left, h: bottom - top }
  } catch {
    // Future cross-origin catalog images can still use their full image bounds.
    return { width, height, left: 0, top: 0, w: width, h: height }
  }
}

interface ArtworkProps {
  item: Pick<SkinInstance, 'weapon' | 'image' | 'appliedStickers'>
  overlay?: React.ReactNode
  alt?: string
  className?: string
  side?: Side
}

/** Place in a sized box. Shows the more decorated side unless explicitly set. */
export const SkinArtwork = memo(function SkinArtwork({ item, alt = '', className = '', side, overlay }: ArtworkProps) {
  const [loaded, setLoaded] = useState<{ source: string; url: string; bounds: ReturnType<typeof measure> }>()
  const box = loaded?.source === item.image ? loaded.bounds : undefined
  const art = appliedArt(item)
  const frontCount = art.filter(({ placement }) => placement.side === 'front').length
  const face = side ?? (frontCount * 2 < art.length ? 'back' : 'front')
  const back = face === 'back'

  return (
    <span className={`skin-artwork ${className}`} data-side={face}>
      <span className="skin-art-crop" style={box ? {
        aspectRatio: box.w / box.h,
        width: `min(100cqw, ${100 * box.w / box.h}cqh)`,
      } : { width: '100%', height: '100%' }}>
        <AssetImage
          alt={alt}
          draggable={false}
          src={item.image}
          style={box ? {
            left: `${-100 * box.left / box.w}%`,
            top: `${-100 * box.top / box.h}%`,
            width: `${100 * box.width / box.w}%`,
            height: `${100 * box.height / box.h}%`,
          } : { width: '100%', height: '100%', objectFit: 'contain' }}
          onLoad={event => {
            const image = event.currentTarget
            const url = image.currentSrc || image.src
            if (!boundsByUrl.has(url)) boundsByUrl.set(url, measure(image))
            setLoaded({ source: item.image, url, bounds: boundsByUrl.get(url) })
          }}
        />
        {box && art.length > 0 && (
          <span className="skin-art-mask" style={{
            maskImage: `url(${JSON.stringify(loaded?.url)})`,
            maskSize: `${100 * box.width / box.w}% ${100 * box.height / box.h}%`,
            maskPosition: `${100 * box.left / (box.width - box.w || 1)}% ${100 * box.top / (box.height - box.h || 1)}%`,
          }}>
            {art.map(({ placement, sticker }, i) => placement.side === face && (
              <AssetImage
                key={i}
                alt=""
                src={sticker.image} fallbackSrc={stickerBadgeUrl(sticker.id)}
                draggable={false}
                style={{
                  width: `${100 * stickerWidth(item)}%`,
                  left: `${100 * placement.x}%`,
                  top: `${100 * placement.y}%`,
                  transform: `translate(-50%, -50%) scaleX(${back ? -1 : 1}) rotate(${placement.rotation}deg)`,
                }}
              />
            ))}
          </span>
        )}
        {box && overlay}
      </span>
    </span>
  )
})

export function AppliedStickerStrip({ item }: { item: ArtworkProps['item'] }) {
  const art = appliedArt(item)
  if (!art.length) return null
  return (
    <span className="applied-art" role="group" aria-label="Applied stickers">
      {art.map(({ placement, sticker }, index) => (
        <span key={index} title={`${sticker.name} · ${sticker.rarity} · ${placement.side}`}>
          <AssetImage alt={sticker.name} draggable={false} src={sticker.image} fallbackSrc={stickerBadgeUrl(sticker.id)} />
        </span>
      ))}
    </span>
  )
}
