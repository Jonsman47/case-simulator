import { useEffect, useRef, useState } from 'react'
import { chooseAnthems, type Kit, type KitLibrary } from '../utils/musicQuiz'

type Clip = Kit
type Status = 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error'
type Session = {
  context?: AudioContext
  master?: GainNode
  source?: AudioBufferSourceNode
  timer?: number
  generation: number
  elapsed: number
  start: number
  audio?: { id: string; buffer: AudioBuffer; gain: number }
  clip?: Clip
}

function stop(s: Session) {
  s.generation++
  window.clearInterval(s.timer)
  if (s.source && s.context) {
    s.elapsed = Math.max(0, s.context.currentTime - s.start)
    s.source.onended = null
    s.source.stop()
    s.source.disconnect()
    s.source = undefined
  }
}

// Decode only on demand. A generation token keeps a late download from
// restarting after navigation, a different preview or an early answer.
export function useKitPlayer(library: KitLibrary, volume: number, muted: boolean) {
  const session = useRef<Session>({generation:0, elapsed:0, start:0})
  const [alternates]=useState(()=>chooseAnthems(library.kits))
  const [duration,setDuration]=useState(0)
  const [level,setLevel] = useState(volume || .6)
  const [silent,setSilent] = useState(muted || !volume)
  const volumeRef = useRef(silent ? 0 : level)
  const [status,setStatus] = useState<Status>('idle')
  const [position,setPosition] = useState(0)
  const [wave,setWave] = useState<number[]>([])
  const [heard,setHeard] = useState(false)
  const [current,setCurrent] = useState<Kit>()

  useEffect(()=>{
    const s = session.current
    const hide = () => {
      if (document.hidden && s.source) {
        stop(s)
        setStatus('paused')
      }
    }
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      stop(s)
      void s.context?.close()
      s.context = undefined
      s.master = undefined
    }
  },[])
  useEffect(()=>{
    const {master,context} = session.current
    volumeRef.current=silent ? 0 : level
    if (master && context) master.gain.setTargetAtTime(volumeRef.current,context.currentTime,.015)
  },[silent,level])

  function pause() {
    stop(session.current)
    setStatus('paused')
  }

  async function play(clip?: Clip, restart = false) {
    const s = session.current
    const requested = clip ?? s.clip
    if (!requested) return
    stop(s)
    const generation = s.generation
    if (clip || restart || s.elapsed >= duration-.01) s.elapsed = 0
    s.clip = requested
    setCurrent(requested)
    setPosition(s.elapsed)
    if (clip) { setWave([]); setHeard(false); setDuration(0) }
    if (silent && clip) { setStatus('paused'); return }
    setStatus('loading')
    try {
      const ctx = s.context ??= new AudioContext()
      if (ctx.state==='suspended') await ctx.resume()
      if (generation!==s.generation) return
      if (!s.master) {
        s.master = ctx.createGain()
        s.master.gain.value = volumeRef.current
        s.master.connect(ctx.destination)
      }
      if (s.audio?.id !== requested.id) {
        const data = await library.read(requested.id,alternates.has(requested.id)?'alternate':'clip')
        if (generation!==s.generation) return
        const buffer = await ctx.decodeAudioData(data)
        if(generation!==s.generation) return
        // Match perceived playback levels without changing the source recording.
        let sum=0, peak=0
        for (let channel=0;channel<buffer.numberOfChannels;channel++) {
          const samples=buffer.getChannelData(channel)
          for (let i=0;i<samples.length;i++) {
            sum+=samples[i]*samples[i]
            peak=Math.max(peak,Math.abs(samples[i]))
          }
        }
        const rms=Math.sqrt(sum/(buffer.numberOfChannels*buffer.length))
        if (!(rms>.0001)) throw Error()
        s.audio = {id:requested.id,buffer,gain:Math.min(.13/rms,.95/peak,3)}
      }
      const {buffer,gain} = s.audio
      const seconds=buffer.duration
      setDuration(seconds)
      const data = buffer.getChannelData(0)
      const peaks = Array.from({length:64},(_,i)=>{
        const start = Math.floor(i*data.length/64)
        let total=0
        for(let j=0;j<1024 && start+j<data.length;j+=8) total+=Math.abs(data[start+j])
        return Math.min(1,.08+total/27)
      })
      setWave(peaks)
      if (document.hidden) {setStatus('paused');return}
      const source = ctx.createBufferSource()
      const ramp = ctx.createGain()
      source.buffer = buffer
      source.connect(ramp).connect(s.master)
      const now = ctx.currentTime, left = seconds-s.elapsed
      ramp.gain.setValueAtTime(0,now)
      ramp.gain.linearRampToValueAtTime(gain,now+Math.min(.003,left/4))
      ramp.gain.setValueAtTime(gain,now+left-Math.min(.01,left/3))
      ramp.gain.linearRampToValueAtTime(0,now+left)
      s.start = now-s.elapsed
      s.source = source
      source.onended=()=>{
        if (s.generation!==generation) return
        window.clearInterval(s.timer)
        s.source=undefined
        s.elapsed=seconds
        setPosition(seconds)
        setStatus('ended')
      }
      source.start(now,s.elapsed,left)
      setHeard(true)
      setStatus('playing')
      s.timer = window.setInterval(()=>setPosition(Math.min(seconds,ctx.currentTime-s.start)),100)
    } catch {
      if(generation===s.generation) setStatus('error')
    }
  }

  function adjust(value: number) {
    volumeRef.current=value
    setSilent(!value)
    if(value>0) setLevel(value)
    if (value>0 && silent && current && status==='paused') void play()
  }
  return {current,duration,heard,level,silent,adjust,status,position,wave,pause,play}
}
