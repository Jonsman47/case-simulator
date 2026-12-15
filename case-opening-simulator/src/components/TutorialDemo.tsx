import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { DemoId } from '../data/featureWalkthroughs'

const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
function subscribe(listener: () => void) {
  motion?.addEventListener('change', listener)
  document.addEventListener('visibilitychange', listener)
  return () => {
    motion?.removeEventListener('change', listener)
    document.removeEventListener('visibilitychange', listener)
  }
}

interface Props {
  clip: DemoId
  autoPlay: boolean
  onPauseChange: (paused: boolean) => void
}

// Key the player by clip. A new lesson always starts at its first frame, even
// when the previous lesson was paused halfway through a click.
export function TutorialDemo({ clip, autoPlay, onPauseChange }: Props) {
  const ref = useRef<HTMLVideoElement>(null)
  const [unavailable, setUnavailable] = useState(false)
  const [playing, setPlaying] = useState(false)
  const reduced = useSyncExternalStore(subscribe, () => Boolean(motion?.matches))
  const visible = useSyncExternalStore(subscribe, () => !document.hidden)
  const shouldPlay = autoPlay && !reduced

  useEffect(() => {
    const video = ref.current
    if (!video) return
    const sync = () => {
      if (shouldPlay && visible) void video.play().catch(() => { /* Manual play remains available. */ })
      else if (!video.paused) video.pause()
      else if (!video.currentTime) video.currentTime = .96 // Still frame with the pointer on the control.
    }
    if (video.readyState >= 2) sync()
    video.addEventListener('loadeddata', sync)
    return () => video.removeEventListener('loadeddata', sync)
  }, [shouldPlay, visible])

  if (unavailable) return null
  return <div className="lesson-demo" data-demo={clip}>
    <video ref={ref} aria-hidden="true" muted loop playsInline disablePictureInPicture
      preload="auto" width="640" height="256"
      src={new URL(`../assets/tutorial/${clip}.webm`, import.meta.url).href}
      onError={() => setUnavailable(true)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    <button type="button" aria-label={playing ? 'Stop preview' : 'Play preview'} onClick={() => {
      const video = ref.current
      if (!video) return
      const pause = !video.paused
      if (pause) video.pause()
      else void video.play().catch(() => setPlaying(false))
      onPauseChange(pause)
    }}>
      {playing ? <Pause size={14} fill="currentColor"/> : <Play size={14} fill="currentColor"/>}
      <span>Demo</span>
    </button>
  </div>
}
