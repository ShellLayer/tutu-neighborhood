import { isCue, visitCue } from './discovery'
import { allPlaces, type Place } from './state'
import { describe, stopDescription } from './voice'

type Options={
  sound:()=>boolean
  available:()=>boolean
  suggest:(scope:Element)=>Element|null
  highlightSpot:(key:string|null)=>void
}

export function installChildGuide(app:HTMLElement,dialog:HTMLDialogElement,options:Options){
  const finger=document.createElement('span')
  finger.className='guide-finger';finger.textContent='👆';finger.setAttribute('aria-hidden','true')
  let looking:Element|null=null,pointing:Element|null=null,fromScene=false,keyboard=false,held=false
  let voiceTimer=0,idleTimer=0,focused=true
  const scope=()=>dialog.open?dialog:app.querySelector('.kid-page')
  const usable=(n:Element|null):n is Element=>!!n&&n.isConnected&&!!scope()?.contains(n)&&!n.matches(':disabled')&&!n.closest('[inert]')&&n.getClientRects().length>0
  function link(target:Element|null){
    app.querySelectorAll('.guide-linked').forEach(n=>n.classList.remove('guide-linked'))
    const pair=target?.getAttribute('data-pair')??(target?.hasAttribute('data-pin')?'place-'+target.getAttribute('data-pin'):'')
    if(pair){
      app.querySelectorAll('[data-pair="'+pair+'"]').forEach(n=>n.classList.add('guide-linked'))
      if(pair.startsWith('place-'))app.querySelector('[data-pin="'+pair.slice(6)+'"]')?.classList.add('guide-linked')
    }
    options.highlightSpot(pair.startsWith('play-')?pair.slice(5):null)
  }
  function unpoint(){
    pointing?.classList.remove('guide-target');pointing=null;finger.remove()
  }
  function arm(){
    window.clearTimeout(idleTimer)
    if(focused&&!held&&!document.hidden)idleTimer=window.setTimeout(point,6500)
  }
  function positionFinger(){
    if(!usable(pointing)){unpoint();return}
    const box=pointing.getBoundingClientRect()
    if(box.bottom<=0||box.top>=innerHeight||box.right<=0||box.left>=innerWidth){unpoint();return}
    finger.style.left=Math.max(8,Math.min(innerWidth-42,box.left+box.width*.68))+'px'
    finger.style.top=Math.max(0,Math.min(innerHeight-43,box.top+box.height*.57))+'px'
  }
  function point(){
    if(document.hidden||held||!focused)return
    if(!options.available()){arm();return}
    const root=scope()
    const next=usable(looking)?looking:root&&options.suggest(root)
    if(!usable(next))return
    unpoint();pointing=next;next.classList.add('guide-target')
    const layer=dialog.open?dialog:document.body
    layer.append(finger)
    positionFinger();link(next)
  }
  function reset(){
    window.clearTimeout(voiceTimer);looking=null;fromScene=false
    unpoint();link(null);stopDescription();arm()
  }
  function look(next:Element|null,scene=false){
    if(next===looking&&scene===fromScene)return
    reset()
    if(!usable(next)||!options.available())return
    looking=next;fromScene=scene;link(next)
    const pin=next.getAttribute('data-pin') as Place|null
    const cue=next.getAttribute('data-guide')??(pin&&allPlaces.includes(pin)?visitCue(pin):'')
    if(isCue(cue)){
      voiceTimer=window.setTimeout(()=>{
        if(looking===next&&usable(next)&&options.available()&&!document.hidden&&focused)describe(cue,options.sound())
      },620)
    }
  }
  const hintFor=(n:EventTarget|null)=>n instanceof Element?n.closest('[data-guide],.on-street [data-pin]'):null
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||held)return
    if(e.target instanceof HTMLCanvasElement&&e.target.closest('#room-surface'))return
    const target=hintFor(e.target)
    if(pointing&&target!==pointing){unpoint();link(looking);arm()}
    if(target!==looking||fromScene)look(target)
  })
  document.addEventListener('pointerout',e=>{
    if(e.pointerType==='mouse'&&looking&&!fromScene&&looking===hintFor(e.target)&&looking!==hintFor(e.relatedTarget))look(null)
  })
  document.addEventListener('pointerdown',()=>{held=true;keyboard=false;reset()},true)
  function release(){held=false;arm()}
  document.addEventListener('pointerup',release,true);document.addEventListener('pointercancel',release,true)
  document.addEventListener('click',reset,true)
  document.addEventListener('keydown',e=>{keyboard=e.key==='Tab';reset()},true)
  document.addEventListener('focusin',e=>{if(keyboard)look(hintFor(e.target))})
  document.addEventListener('focusout',e=>{if(looking===hintFor(e.target))look(null)})
  document.addEventListener('visibilitychange',reset)
  window.addEventListener('blur',()=>{focused=false;held=false;reset()})
  window.addEventListener('focus',()=>{focused=true;arm()})
  window.addEventListener('resize',positionFinger)
  document.addEventListener('scroll',positionFinger,true)
  dialog.addEventListener('close',reset)
  // Some games replace their buttons after a correct choice or a musical demonstration.
  new MutationObserver(()=>{
    if((looking&&!usable(looking))||(pointing&&!usable(pointing)))reset()
  }).observe(dialog,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','open']})
  arm()
  return {reset,point,scene(key:string|null){
    if(key)look(app.querySelector('[data-action="play"][data-key="'+key+'"]'),true)
    else if(fromScene)look(null)
  }}
}
