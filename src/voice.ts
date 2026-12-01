import lines from './words.json'

export type Cue = keyof typeof lines
let player: HTMLAudioElement | undefined
let last: Cue = 'welcome'
export function stopVoice() {
  if (player) player.pause()
}
export function say(cue: Cue, enabled: boolean) {
  last = cue
  stopVoice()
  if (!enabled) return
  const audio = player ||= new Audio()
  audio.src = import.meta.env.BASE_URL + 'voice/' + cue + '.wav'
  audio.volume = .88
  void audio.play().catch(() => {})
}
export function replay(enabled: boolean) { say(last, enabled) }
