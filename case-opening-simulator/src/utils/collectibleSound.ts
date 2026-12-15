import type { GameState } from '../data/gameState'

let audio: AudioContext | undefined
type Cue = 'turn' | 'open' | 'new' | 'correct' | 'miss' | 'perfect'

export function playCue(settings: GameState['settings'], cue: Cue) {
  if (!settings.soundEnabled || !settings.soundVolume || typeof AudioContext === 'undefined') return
  try {
    const ctx = audio ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    const now = ctx.currentTime
    const level = Math.min(1, settings.soundVolume)
    if (cue === 'turn') {
      // Two short, filtered paper sounds for the lift and the landing.
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.36), ctx.sampleRate)
      const samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      const paper = ctx.createBufferSource()
      paper.buffer = buffer
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.setValueAtTime(3400, now)
      band.frequency.exponentialRampToValueAtTime(640, now + 0.33)
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0, now)
      for (const [t, volume] of [[0.045, 0.16], [0.19, 0.025], [0.26, 0.2], [0.35, 0]]) {
        gain.gain.linearRampToValueAtTime(volume * level, now + t)
      }
      paper.connect(band).connect(gain).connect(ctx.destination)
      paper.start(now)
      return
    }
    const notes = { open: [660], new: [523, 784, 1047], correct: [659, 988], miss: [330, 247], perfect: [523, 659, 784, 1047] }
    notes[cue].forEach((hz, i) => {
      const start = now + i * 0.078
      const tone = ctx.createOscillator()
      const gain = ctx.createGain()
      tone.type = 'sine'
      tone.frequency.value = hz
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.085 * level, start + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.32)
      tone.connect(gain).connect(ctx.destination)
      tone.start(start)
      tone.stop(start + 0.33)
    })
  } catch { /* Audio may be unavailable in private or embedded browsers. */ }
}
