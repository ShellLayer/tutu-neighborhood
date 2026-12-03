import lines from './words.json'

export type Cue = keyof typeof lines
let player: HTMLAudioElement | undefined
let last: Cue = 'welcome'
let playing: Cue|undefined
let describing=false
export function stopVoice() {
  player?.pause()
  playing=undefined;describing=false
}
function play(cue:Cue,preview:boolean){
  if (cue===playing && player && !player.paused && !player.ended){describing=preview;return}
  const audio = player ||= new Audio()
  stopVoice()
  playing=cue;describing=preview
  audio.src = import.meta.env.BASE_URL + 'voice/' + cue + '.mp3'
  audio.volume = .88
  void audio.play().catch(() => {})
}
export function say(cue:Cue,enabled:boolean){
  last=cue
  if(enabled)play(cue,false);else stopVoice()
}
// Exploring a different picture must never replace the current instruction on replay.
export function describe(cue:Cue,enabled:boolean){if(enabled)play(cue,true)}
export function stopDescription(){if(describing)stopVoice()}
export function replay(enabled: boolean) {
  stopVoice()
  say(last, enabled)
}
