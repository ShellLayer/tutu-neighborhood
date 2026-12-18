import { connectAudio } from './audio-space'

export type FoleyKind =
  | 'pop'
  | 'brush'
  | 'fabric'
  | 'switch'
  | 'crack'
  | 'swirl'
  | 'splash'
  | 'wood'
  | 'sparkle'
  | 'snap'

let audioCtx: AudioContext | undefined
let noiseBuffer: AudioBuffer | undefined

function getContext() {
  if (typeof AudioContext === 'undefined') return null
  try {
    audioCtx ||= new AudioContext()
    if (audioCtx.state === 'suspended') void audioCtx.resume().catch(() => {})
    return audioCtx
  } catch {
    return null
  }
}

function getNoise(ctx: AudioContext) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer
  const length = Math.floor(ctx.sampleRate * 0.6)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < length; index++) {
    data[index] = Math.random() * 2 - 1
  }
  noiseBuffer = buffer
  return buffer
}

function playFilteredNoise(
  ctx: AudioContext,
  duration: number,
  filterType: BiquadFilterType,
  freqStart: number,
  freqEnd: number,
  gainPeak: number,
  q = 1.2,
) {
  const now = ctx.currentTime
  const source = ctx.createBufferSource()
  source.buffer = getNoise(ctx)
  const filter = ctx.createBiquadFilter()
  filter.type = filterType
  filter.Q.setValueAtTime(q, now)
  filter.frequency.setValueAtTime(freqStart, now)
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.025, duration * 0.3))
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  source.connect(filter).connect(gain); connectAudio(ctx, gain)
  source.start(now)
  source.stop(now + duration + 0.02)
}

function playTone(
  ctx: AudioContext,
  type: OscillatorType,
  freqStart: number,
  freqEnd: number,
  duration: number,
  gainPeak: number,
  delay = 0,
) {
  const now = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(freqStart, now)
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.014, duration * 0.25))
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  osc.connect(gain); connectAudio(ctx, gain)
  osc.start(now)
  osc.stop(now + duration + 0.02)
}

export function playFoley(kind: FoleyKind, enabled = true) {
  if (!enabled) return
  const ctx = getContext()
  if (!ctx) return
  try {
    switch (kind) {
      case 'pop':
        playTone(ctx, 'sine', 340, 880, 0.09, 0.09)
        playTone(ctx, 'triangle', 620, 1180, 0.06, 0.04, 0.015)
        break
      case 'brush':
        playFilteredNoise(ctx, 0.14, 'bandpass', 1600, 2900, 0.07, 1.4)
        break
      case 'fabric':
        playFilteredNoise(ctx, 0.22, 'bandpass', 620, 1150, 0.055, 0.9)
        break
      case 'switch':
        playTone(ctx, 'triangle', 980, 320, 0.045, 0.08)
        playTone(ctx, 'sine', 520, 240, 0.05, 0.05, 0.03)
        break
      case 'crack':
        playFilteredNoise(ctx, 0.065, 'highpass', 2200, 4200, 0.1, 1.1)
        playTone(ctx, 'triangle', 740, 260, 0.055, 0.06, 0.01)
        break
      case 'swirl':
        playFilteredNoise(ctx, 0.18, 'bandpass', 480, 960, 0.05, 2.2)
        playTone(ctx, 'sine', 290, 460, 0.14, 0.035)
        break
      case 'splash':
        playFilteredNoise(ctx, 0.28, 'bandpass', 900, 2200, 0.075, 1.1)
        playTone(ctx, 'sine', 420, 740, 0.12, 0.04, 0.03)
        break
      case 'wood':
        playTone(ctx, 'triangle', 390, 210, 0.08, 0.09)
        playTone(ctx, 'sine', 780, 520, 0.045, 0.04)
        break
      case 'snap':
        playTone(ctx, 'sine', 460, 690, 0.09, 0.07)
        playTone(ctx, 'sine', 690, 920, 0.11, 0.05, 0.045)
        break
      case 'sparkle':
        playTone(ctx, 'sine', 660, 680, 0.16, 0.055, 0)
        playTone(ctx, 'sine', 880, 910, 0.18, 0.05, 0.065)
        playTone(ctx, 'sine', 1175, 1220, 0.22, 0.045, 0.13)
        break
    }
  } catch {}
}
