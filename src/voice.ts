import lines from './words.json'

export type Cue = keyof typeof lines
let player: HTMLAudioElement | undefined
let last: Cue = 'welcome'
let playing: Cue|undefined
export function stopVoice() {
  player?.pause()
  playing=undefined
}
export function say(cue: Cue, enabled: boolean) {
  last = cue
  if (!enabled) { stopVoice();return }
  if (cue===playing && player && !player.paused && !player.ended) return
  const audio = player ||= new Audio()
  stopVoice()
  playing=cue
  audio.src = import.meta.env.BASE_URL + 'voice/' + cue + '.mp3'
  audio.volume = .88
  void audio.play().catch(() => {})
}
export function replay(enabled: boolean) {
  stopVoice()
  say(last, enabled)
}
