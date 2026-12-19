import {tutuPortrait} from './art'
import {tileArt} from './picnic-art'
import {cutout} from './tour-art'
import {playFoley} from './foley'
import {radio} from './home-radio'
import {stopVoice,type Cue} from './voice'
import {formatPlaytime,IDLE_PAUSE_SECONDS} from '../shared/playtime.mjs'
import {beginPlaytime,loadPlaytime,savePlaytime,settlePlaytime} from './parent-controls'
import {isEyeFrozen} from './eye-freeze'

let overlay:HTMLElement|undefined,lastVisibleAt=0,visible=!document.hidden
let openParent:(onDone:()=>void)=>void=()=>{}
let speak:(cue:Cue)=>void=()=>{}
let sound:()=>boolean=()=>false
const IDLE_MS=IDLE_PAUSE_SECONDS*1000
const WARN_SECONDS=120
let lastInputAt=Date.now(),warnedSession=0,announcedBreak=0,idleChip:HTMLElement|undefined
let countedSinceInput=0,pausedByIdle=false,wasFrozen=false
let hiddenAt=0,idleBeforeHide=0

export function isPlaytimeBlocked(){return !!overlay}

function hideIdleChip(){idleChip?.remove();idleChip=undefined}

function showIdleChip(text:string){
  if(idleChip&&!idleChip.isConnected)idleChip=undefined
  if(idleChip){idleChip.textContent=text;return}
  idleChip=document.createElement('div')
  idleChip.className='playtime-notice'
  idleChip.setAttribute('role','status')
  idleChip.textContent=text
  const dialog=document.querySelector('dialog[open]')
  ;(dialog??document.body).append(idleChip)
}

function removeOverlay(){
  overlay?.remove();overlay=undefined
  hideIdleChip()
  const app=document.getElementById('app')
  if(app)app.inert=false
}

function overlayCard(state:ReturnType<typeof loadPlaytime>){
  const done=state.breakStartedAt&&state.breakRemaining<=0
  if(done)return '<section class="playtime-card"><div class="playtime-moon" aria-hidden="true">'+cutout('sunflower')+'</div><div class="playtime-avatar">'+tutuPortrait()+'</div><button type="button" class="playtime-hear" data-playtime-action="hear" aria-label="再听一遍休息提示">'+tileArt('👂')+'</button><h2>休息好啦</h2><p>小眼睛亮晶晶，想继续玩就点一下吧。</p><button type="button" class="playtime-resume" data-playtime-action="resume">继续玩</button><button type="button" class="playtime-parent" data-playtime-action="parent">🔐 找家长</button></section>'
  return '<section class="playtime-card"><div class="playtime-moon" aria-hidden="true">'+cutout('moon')+'</div><div class="playtime-avatar">'+tutuPortrait(true)+'</div><button type="button" class="playtime-hear" data-playtime-action="hear" aria-label="再听一遍休息提示">'+tileArt('👂')+'</button><h2>今天先玩到这里</h2><p>兔兔也要让小眼睛休息一下啦。</p><div class="playtime-break-clock">'+formatPlaytime(state.breakRemaining)+'</div><p class="playtime-break-note">看看窗外、喝点水，等月亮走一圈再回来。</p><button type="button" class="playtime-parent" data-playtime-action="parent">🔐 找家长</button></section>'
}

function lock(){
  if(overlay||!visible||isEyeFrozen())return
  stopVoice();radio.pause()
  const app=document.getElementById('app')
  if(app)app.inert=true
  const dialog=document.querySelector<HTMLDialogElement>('dialog[open]')
  if(dialog)dialog.close()
  hideIdleChip()
  const root=document.createElement('div')
  root.className='playtime-overlay'
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','本次游玩时间结束，正在休息')
  root.innerHTML=overlayCard(loadPlaytime())
  document.body.append(root);overlay=root
  root.addEventListener('click',event=>{
    const action=(event.target as HTMLElement).closest<HTMLElement>('[data-playtime-action]')?.dataset.playtimeAction
    if(action==='hear')speak(loadPlaytime().breakRemaining<=0?'playtimeDone':'playtimeRest')
    else if(action==='parent')openParent(()=>{removeOverlay();speak('welcome')})
    else if(action==='resume'){
      savePlaytime(beginPlaytime(loadPlaytime(),Date.now()))
      warnedSession=0;removeOverlay();speak('welcome');playFoley('sparkle',sound())
    }
  })
  announcedBreak=loadPlaytime().breakStartedAt
  speak('playtimeRest')
  update()
}

function update(){
  if(isEyeFrozen())return
  const state=loadPlaytime()
  if(overlay){
    const done=state.breakStartedAt&&state.breakRemaining<=0
    if(done&&announcedBreak!==state.breakStartedAt){
      announcedBreak=state.breakStartedAt
      overlay.innerHTML=overlayCard(state)
      speak('playtimeDone')
    }else if(!done){
      const clock=overlay.querySelector<HTMLElement>('.playtime-break-clock')
      if(clock)clock.textContent=formatPlaytime(state.breakRemaining)
    }
  }
  if(!state.breakStartedAt&&overlay){removeOverlay();playFoley('sparkle',sound())}
}

function warnBeforeEnd(state:ReturnType<typeof loadPlaytime>){
  if(!state.startedAt||state.breakStartedAt||state.remaining>WARN_SECONDS||warnedSession===state.startedAt)return
  warnedSession=state.startedAt
  showIdleChip('还有两分钟，慢慢收尾哦')
  speak('playtimeSoon')
}

function tick(){
  const now=Date.now()
  if(isEyeFrozen()){
    if(!wasFrozen){wasFrozen=true;pausedByIdle=false;hideIdleChip()}
    countedSinceInput=0
    lastVisibleAt=now
    return
  }
  if(wasFrozen){
    wasFrozen=false
    lastInputAt=now
    countedSinceInput=0
    pausedByIdle=false
    hideIdleChip()
  }
  if(visible){
    const elapsed=Math.max(0,(now-lastVisibleAt)/1000)
    const seconds=elapsed>10?0:elapsed
    const idle=now-lastInputAt>=IDLE_MS
    const before=loadPlaytime()
    const refund=idle&&!before.breakStartedAt?countedSinceInput:0
    if(idle)countedSinceInput=0
    const next=settlePlaytime(before,{seconds:idle?0:seconds,refund,now})
    if(!idle&&seconds>0)countedSinceInput+=seconds
    if(!next.startedAt||next.breakStartedAt)countedSinceInput=0
    if(next!==before)savePlaytime(next)
    if(next.breakStartedAt){
      pausedByIdle=false
      lock()
    }else{
      update()
      if(!idle)warnBeforeEnd(next)
      const active=next.startedAt&&!next.breakStartedAt&&!overlay
      if(active&&idle){
        pausedByIdle=true
        showIdleChip('⏸ 计时暂停啦 · 动一下就继续')
      }else if(pausedByIdle){
        pausedByIdle=false
        hideIdleChip()
      }
    }
  }
  lastVisibleAt=now
}

export function mountPlaytimeGuard(options:{openParent:(onDone:()=>void)=>void;voice:(cue:Cue)=>void;sound:()=>boolean}){
  openParent=options.openParent;speak=options.voice;sound=options.sound
  lastVisibleAt=Date.now();lastInputAt=Date.now()
  const markInput=()=>{
    lastInputAt=Date.now()
    countedSinceInput=0
    if(pausedByIdle){
      pausedByIdle=false
      hideIdleChip()
      const state=loadPlaytime()
      warnBeforeEnd(state)
      if(state.startedAt&&!state.breakStartedAt&&state.remaining<=WARN_SECONDS&&!idleChip)showIdleChip('还有两分钟，慢慢收尾哦')
    }
  }
  for(const type of ['pointerdown','pointermove','keydown','wheel','touchstart','scroll'])document.addEventListener(type,markInput,{passive:true,capture:true})
  window.setInterval(tick,500)
  document.addEventListener('visibilitychange',()=>{
    const now=Date.now()
    visible=!document.hidden
    if(document.hidden){
      stopVoice();radio.pause()
      if(overlay)removeOverlay()
      hiddenAt=now
      idleBeforeHide=now-lastInputAt
      return
    }
    const away=hiddenAt?Math.max(0,now-hiddenAt):0
    const awayIdle=idleBeforeHide+away>=IDLE_MS
    if(awayIdle&&countedSinceInput>0){
      const before=loadPlaytime()
      const next=settlePlaytime(before,{seconds:0,refund:countedSinceInput,now})
      if(next!==before)savePlaytime(next)
    }
    countedSinceInput=0
    lastVisibleAt=now
    lastInputAt=awayIdle?now-IDLE_MS:now
    pausedByIdle=false
    hideIdleChip()
    if(visible)tick()
  })
  window.addEventListener('pageshow',()=>{
    lastVisibleAt=Date.now()
    if(!document.hidden)tick()
  })
  window.addEventListener('pagehide',()=>{stopVoice();radio.pause()})
  if(new URLSearchParams(location.search).has('playtimeTest')){
    const hooks={
      idle:(ms:number)=>{lastInputAt=Date.now()-ms},
      advance:(seconds:number)=>{
        const before=loadPlaytime()
        const next=settlePlaytime(before,{seconds,now:Date.now()})
        countedSinceInput+=seconds
        if(next!==before)savePlaytime(next)
      },
      tick:()=>tick(),
    }
    ;(window as Window & {__playtimeTest?:typeof hooks}).__playtimeTest=hooks
  }
  tick()
}
