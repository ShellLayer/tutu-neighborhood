import {tutuPortrait} from './art'
import {playFoley} from './foley'
import {radio} from './home-radio'
import {stopVoice,type Cue} from './voice'
import {formatPlaytime} from '../shared/playtime.mjs'
import {loadPlaytime,savePlaytime,tickPlaytime} from './parent-controls'
import {isEyeFrozen} from './eye-freeze'

let overlay:HTMLElement|undefined,timer=0,lastVisibleAt=0,visible=!document.hidden
let openParent:(onDone:()=>void)=>void=()=>{}
let speak:(cue:Cue)=>void=()=>{}
let sound:()=>boolean=()=>false

export function isPlaytimeBlocked(){return !!overlay}

function removeOverlay(){
  overlay?.remove();overlay=undefined
  const app=document.getElementById('app')
  if(app)app.inert=false
}

function lock(){
  if(overlay||!visible||isEyeFrozen())return
  stopVoice();radio.pause()
  const app=document.getElementById('app')
  if(app)app.inert=true
  const dialog=document.querySelector<HTMLDialogElement>('dialog[open]')
  if(dialog)dialog.close()
  const root=document.createElement('div')
  root.className='playtime-overlay'
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','本次游玩时间结束，正在休息')
  root.innerHTML='<section class="playtime-card"><div class="playtime-moon" aria-hidden="true">🌙</div><div class="playtime-avatar">'+tutuPortrait(true)+'</div><button type="button" class="playtime-hear" aria-label="再听一遍休息提示">👂</button><h2>今天先玩到这里</h2><p>兔兔也要让小眼睛休息一下啦。</p><div class="playtime-break-clock"></div><p class="playtime-break-note">看看窗外、喝点水，等月亮走一圈再回来。</p><button type="button" class="playtime-parent">🔐 找家长</button></section>'
  document.body.append(root);overlay=root
  root.querySelector<HTMLButtonElement>('.playtime-parent')!.addEventListener('click',()=>openParent(()=>{removeOverlay();speak('welcome')}))
  root.querySelector<HTMLButtonElement>('.playtime-hear')!.addEventListener('click',()=>speak('playtimeRest'))
  speak('playtimeRest')
  update()
}

function update(){
  if(isEyeFrozen())return
  const state=loadPlaytime()
  if(state.breakStartedAt&&overlay){
    const clock=overlay.querySelector<HTMLElement>('.playtime-break-clock')
    if(clock)clock.textContent=formatPlaytime(state.breakRemaining)
  }
  if(!state.breakStartedAt&&overlay){removeOverlay();playFoley('sparkle',sound())}
}

function tick(){
  const now=Date.now()
  if(visible){
    const elapsed=Math.max(0,(now-lastVisibleAt)/1000)
    const seconds=elapsed>10?0:elapsed
    const before=loadPlaytime()
    const next=tickPlaytime(before,seconds,now)
    if(next!==before)savePlaytime(next)
    if(next.breakStartedAt)lock()
    else update()
  }
  lastVisibleAt=now
}

export function mountPlaytimeGuard(options:{openParent:(onDone:()=>void)=>void;voice:(cue:Cue)=>void;sound:()=>boolean}){
  openParent=options.openParent;speak=options.voice;sound=options.sound
  lastVisibleAt=Date.now()
  timer=window.setInterval(tick,500)
  document.addEventListener('visibilitychange',()=>{
    visible=!document.hidden
    if(document.hidden){
      stopVoice();radio.pause()
      if(overlay)removeOverlay()
    }
    lastVisibleAt=Date.now()
    if(visible)tick()
  })
  window.addEventListener('pagehide',()=>{stopVoice();radio.pause()})
  tick()
}
