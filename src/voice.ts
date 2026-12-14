import lines from './words.json'
import { radio } from './home-radio'

export type Cue = keyof typeof lines
let player: HTMLAudioElement | undefined
let last: Cue = 'welcome'
let playing: Cue|undefined
let describing=false
let session=0
function ensurePlayer(){
  if(player)return player
  const audio=new Audio()
  const finish=()=>{
    if(playing===undefined)return
    playing=undefined;describing=false
    radio.setDucked(false)
  }
  audio.addEventListener('ended',finish)
  audio.addEventListener('error',finish)
  player=audio
  return audio
}
export function stopVoice() {
  session++
  player?.pause()
  playing=undefined;describing=false
  radio.setDucked(false)
}
function play(cue:Cue,preview:boolean){
  if (cue===playing && player && !player.paused && !player.ended){describing=preview;return}
  const audio = ensurePlayer()
  const currentSession=++session
  audio.pause()
  playing=cue;describing=preview
  radio.setDucked(true)
  audio.src = import.meta.env.BASE_URL + 'voice/' + cue + '.mp3'
  audio.volume = .88
  void audio.play().catch(() => {
    if(currentSession!==session)return
    playing=undefined;describing=false
    radio.setDucked(false)
  })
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
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()})
window.addEventListener('pagehide',stopVoice)
