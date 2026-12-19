import { child, icon } from './art'
import { sticker, stickerAt } from './stickers'
import { itemNames, type ClawPrize } from './state'
import type { Cue } from './voice'
import { spriteAt, type ToyItem } from './picnic-art'
import {earnCoinsButton,refundCoins,spendCoins,walletBalance,walletPrices} from './wallet'
import { popIn } from './motion'

type Game = 'clawGame' | 'skateGame'
type Hooks = { voice:(cue:Cue)=>void; bell:()=>void; prize:(prize:ClawPrize)=>boolean; lap:()=>void }
const toys:ClawPrize[]=['bunnyPlush','pandaPlush','lollipop']
const prizeArt:Record<ClawPrize,ToyItem>={bunnyPlush:'bunny',pandaPlush:'panda',lollipop:'pinkPop'}
const toyX=[115,265,412]
const lanes=[152,216,280]
const courses=[[0,2,1,0],[2,0,2,1]]
const button=(action:string,label:string,art:string,primary=false)=>`<button type="button" data-arc="${action}" aria-label="${label}" class="arc-btn${primary?' primary':''}">${art}<span>${label}</span></button>`
const control=(action:string,label:string,art:string)=>`<button type="button" data-arc="${action}" class="arc-tool" aria-label="${label}" title="${label}">${icon(art,23)}</button>`
const arrow=(rotation:number)=>`<span style="transform:rotate(${rotation}deg)">${icon('arrow',22)}</span>`

function cabinet() {
  const shelf=toys.map((key,i)=>`<g data-slot="${i}"><ellipse cx="${toyX[i]}" cy="263" rx="46" ry="10" fill="#759e9255"/>${spriteAt(prizeArt[key],toyX[i]-42,187,84)}</g>`).join('')
  const bunting=`<path d="M29 52q135 26 271 0t271 0" fill="none" stroke="#a87470" stroke-width="2.5"/>`+
    [96,178,260,342,424,506].map((x,i)=>`<path d="m${x-21} 50 42 0-21 25Z" fill="${['#f3c977','#e7ab95','#a6becb'][i%3]}" stroke="#fff6df" stroke-width="1.5"/>`).join('')
  const stars=[86,196,330,452,540].map((x,i)=>`<g transform="translate(${x} ${118+(i%2)*26})" opacity=".5">${stickerAt('star',-11,-11,22)}</g>`).join('')
  return `<rect width="600" height="330" rx="25" fill="#d99293"/>
    <rect x="17" y="13" width="566" height="300" rx="21" fill="#f6c8a7" stroke="#a87470" stroke-width="4"/>
    <rect x="29" y="39" width="542" height="233" rx="14" fill="#b7dcd0" stroke="#8f9d87" stroke-width="4"/>
    <path d="M32 204q90-31 166-6t164 2 203-6v73H32Z" fill="#cfe5c7"/>
    ${bunting}${stars}
    <path d="M38 72H559" stroke="#75978b" stroke-width="9" stroke-linecap="round"/>
    <path d="M40 69H558" stroke="#f7eed2" stroke-width="3"/>
    ${[85,172,260,348,436,524].map((x,i)=>`<circle cx="${x}" cy="24" r="5" fill="${i%2?'#fff2c5':'#de9a8d'}"/>`).join('')}
    <rect x="475" y="265" width="84" height="35" rx="11" fill="#8c7270"/><path d="M482 292h68" stroke="#f2cea2" stroke-width="5"/>
    <ellipse id="arc-halo" cy="257" rx="54" ry="14" fill="#f9e192" stroke="#fdf5c5" stroke-width="4"/>
    ${shelf}<g id="arc-held"></g>
    <g id="arc-arm"><rect x="-19" y="58" width="38" height="20" rx="8" fill="#679e91" stroke="#667f6d" stroke-width="3"/>
      <path id="arc-cable" stroke="#8d7663" stroke-width="5"/><g id="arc-pincer"><circle r="8" fill="#f1bd68" stroke="#8d7663" stroke-width="3"/>
        <path d="m-4 5-17 17 10 11m15-28 17 17-10 11" fill="none" stroke="#7b8178" stroke-linejoin="round" stroke-linecap="round" stroke-width="6"/></g></g>
    ${toys.map((key,i)=>`<rect data-select="${i}" x="${toyX[i]-58}" y="167" width="116" height="103" rx="16" fill="transparent"><title>${itemNames[key]}</title></rect>`).join('')}`
}
function rink(){
  const windows=Array.from({length:6},(_,i)=>`<g transform="translate(${i*104-10} 0)"><path d="M4 80V40q9-40 49-37t41 37v40Z" fill="#eef0d6" stroke="#9bb4a3" stroke-width="4"/><path d="M48 13v58M7 48h82" stroke="#c3d2bc" stroke-width="4"/></g>`).join('')
  const track=lanes.map((y,i)=>`<path d="M0 ${y-30}H600v62H0Z" fill="${['#d9dfc0','#c4ddcd','#bdd8d9'][i]}"/>
    <path d="m205 ${y-6} 10 7-10 7m204-14 10 7-10 7m155-14 10 7-10 7" fill="none" stroke="#fff4cf" opacity=".62" stroke-width="4" stroke-linecap="round"/>
    <path class="arc-dash" d="M-80 ${y+30}h780" stroke="#fff4cf" stroke-width="4" stroke-dasharray="27 18"/>`).join('')
  return `<rect width="600" height="330" fill="#b9d6c9"/>${windows}
    <path d="M4 9q145 65 302 0t290 0" fill="none" stroke="#978777" stroke-width="2"/>
    ${[53,98,145,193,244,337,397,448,505,555].map((x,i)=>`<path d="m${x} ${i<5?21+12*Math.sin(i*.8):7} 16 1-8 13Z" fill="${['#e7ab95','#ebca81','#a6becb'][i%3]}"/>`).join('')}
    <path d="M0 86h600v39H0Z" fill="#a3b4a4"/><path d="M0 88h600M0 113h600" stroke="#ece4c5" stroke-width="5"/>
    ${track}<path d="M0 312h600v18H0Z" fill="#cfb69b"/>
    <g id="arc-gate"></g><g id="arc-skater"><ellipse cx="0" cy="0" rx="27" ry="6" fill="#718b7960"/>
    <g transform="translate(-27 -69) scale(.76)">${child()}</g>${stickerAt('skate',-21,-17,21,-4)}${stickerAt('skate',0,-17,21,6)}</g>
    <g id="arc-glint" aria-hidden="true" visibility="hidden">${stickerAt('star',-15,-15,30)}</g>
    ${lanes.map((y,i)=>`<rect data-lane="${i}" x="0" y="${y-30}" width="600" height="62" fill="transparent"/>`).join('')}`
}
const cone=(y:number)=>`<g transform="translate(0 ${y})"><ellipse cy="1" rx="20" ry="5" fill="#9d997777"/><path d="m-16-2 11-27q5-8 10 0l11 27Z" fill="#e6a273" stroke="#a97b61" stroke-width="2"/><path d="M-8-14h16" stroke="#fff2c9" stroke-width="5"/></g>`
const flag=`<g stroke="#987e66" stroke-width="4"><path d="M-10 124v167M35 117v166"/><path d="m-10 131 45-7v24l-45 8Z" fill="#f3c977"/></g>${stickerAt('star',-2,124,24)}`
const setPosition=(node:Element,x:number,y:number)=>node.setAttribute('transform',`translate(${x} ${y})`)

export function openArcade(dialog:HTMLDialogElement,game:Game,hooks:Hooks):()=>void {
  const claw=game==='clawGame', reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const title=claw?'抓娃娃':'轮滑摘星', controller=new AbortController(), listen={signal:controller.signal}
  let frame=0, previous=0, done=false, course=0, lastCue:Cue=game
  let slot=1, elapsed=-1, carriage=toyX[slot]
  let lane=1, playerY=lanes[lane], progress=0, gateX=520, heldAtCone=false, traveled=0, glint=0
  const speak=(cue:Cue)=>{lastCue=cue;hooks.voice(cue)}
  const node=<T extends Element=HTMLElement>(selector:string)=>dialog.querySelector<T>(selector)!
  function controls(){
    return claw?
      button('left','向左',arrow(180))+button('grab',`抓！${walletPrices.clawPlay} 🪙`,sticker('clawGame',31),true)+button('right','向右',arrow(0)):
      button('up','往上滑',arrow(-90))+button('down','往下滑',arrow(90))
  }
  function drawGate(){
    const target=courses[course][progress]
    node('#arc-gate').innerHTML=target===undefined?flag:
      lanes.map((y,i)=>i===target?`<ellipse cy="${y}" rx="39" ry="12" fill="#fff0b7" stroke="#e0c16e" stroke-width="2"/>${stickerAt('star',-24,y-32,48)}`:cone(y)).join('')
    node('.arc-count').innerHTML=courses[course].map((_,i)=>`<span class="${i<progress?'lit':''}">${sticker('star',25)}</span>`).join('')
    node('.arc-count').setAttribute('aria-label',`已摘${progress}颗星，${target===undefined?'滑向终点':'下一颗在'+['上','中','下'][target]+'面'}`)
  }
  function start(){
    cancelAnimationFrame(frame);previous=0;done=false;slot=1;elapsed=-1;carriage=toyX[slot]
    lane=1;playerY=lanes[lane];progress=0;gateX=520;heldAtCone=false;traveled=0;glint=0
    dialog.classList.add('arc-dialog');dialog.setAttribute('aria-label',title)
    dialog.innerHTML=`<div class="dialog-head"><h2>${title}</h2><div class="table-tools">${control('hear','再听一遍','replay')}${control('exit','收起来','close')}</div></div>
      <div class="arc-stage"><svg id="arc-board" viewBox="0 0 600 330" role="img" aria-label="${title}">${claw?cabinet():rink()}</svg>
      <div class="arc-result" hidden role="status"></div></div>
      <div class="arc-foot"><div class="arc-count" role="status"></div><div class="arc-controls">${controls()}</div></div>`
    if(!claw)drawGate()
    else node('.arc-count').textContent=`每次 ${walletPrices.clawPlay} 🪙 · 余额 ${walletBalance()} 🪙`
    if(!dialog.open)dialog.showModal()
    node<HTMLButtonElement>(claw?'[data-arc="grab"]':'[data-arc="up"]').focus({preventScroll:true})
    speak(game);frame=requestAnimationFrame(tick)
  }
  function finish(key:string,label:string){
    done=true
    const result=node('.arc-result')
    result.hidden=false;result.innerHTML=sticker(key,58)+`<b>${label}</b>`
    popIn(result,.9)
    node('.arc-controls').innerHTML=button('again',claw?'再抓一次':'再滑一圈',icon('replay',24),true)+button('exit','好了',icon('check',23))
    node<HTMLButtonElement>('[data-arc="again"]').focus({preventScroll:true})
  }
  function clawFrame(dt:number){
    const active=elapsed>=0
    if(active)elapsed+=dt*(reduced?3.4:1)
    const t=Math.max(elapsed,0)
    const depth=t<.45?t/.45:t<.65?1:Math.max(0,1-(t-.65)/.46)
    const move=Math.min(1,Math.max(0,(t-1.11)/.53))
    if(active)carriage=toyX[slot]+(517-toyX[slot])*move
    else carriage+=(toyX[slot]-carriage)*Math.min(1,dt*15)
    setPosition(node('#arc-arm'),carriage,0)
    node('#arc-halo').setAttribute('cx',String(toyX[slot]))
    const hinge=91+depth*104
    node('#arc-cable').setAttribute('d',`M0 77V${hinge}`)
    setPosition(node('#arc-pincer'),0,hinge)
    if(t>=.45){
      node(`[data-slot="${slot}"]`).setAttribute('visibility','hidden')
      const held=node('#arc-held')
      if(!held.childElementCount)held.innerHTML=spriteAt(prizeArt[toys[slot]],-40,0,80)
      setPosition(held,carriage,hinge+8+Math.max(0,t-1.64)*500)
    }
    if(t>=1.94){
      if(!hooks.prize(toys[slot])){refundCoins(walletPrices.clawPlay);speak('inventoryFull');finish('bag','书包装满啦，金币已退回');return}
      speak((['prizeBunny','prizePanda','prizeCandy'] as const)[slot])
      finish(toys[slot],itemNames[toys[slot]]+'到手啦')
    }
  }
  function skateFrame(dt:number){
    const dy=lanes[lane]-playerY
    playerY+=Math.sign(dy)*Math.min(Math.abs(dy),dt*280)
    const target=courses[course][progress], aligned=target===undefined||Math.abs(lanes[target]-playerY)<15
    const before=gateX
    gateX=Math.max(112,gateX-dt*145)
    traveled+=before-gateX
    const lean=reduced?0:Math.min(7,Math.max(-7,dy*.13)) + Math.sin(traveled/27)*1.7
    node('#arc-skater').setAttribute('transform',`translate(112 ${playerY}) rotate(${lean})`)
    setPosition(node('#arc-gate'),gateX,0)
    if(!reduced)dialog.querySelectorAll('.arc-dash').forEach(mark=>mark.setAttribute('stroke-dashoffset',String(-traveled%45)))
    if(glint>0){
      glint=Math.max(0,glint-dt)
      const shine=node('#arc-glint');shine.setAttribute('visibility',glint?'visible':'hidden')
      setPosition(shine,143+(reduced?0:(.65-glint)*22),playerY-48-(reduced?0:(.65-glint)*52))
      shine.setAttribute('opacity',String(Math.min(1,glint*3)))
    }
    if(gateX>112)return
    if(!aligned){if(!heldAtCone){heldAtCone=true;speak('skateHelp')}return}
    if(target===undefined){hooks.lap();speak('lapDone');finish('skateGame','滑到终点啦');return}
    progress++;glint=.65;hooks.bell();gateX=progress===courses[course].length?320:510;heldAtCone=false;lastCue=game
    drawGate()
  }
  function tick(time:number){
    if(!dialog.open||controller.signal.aborted||done)return
    const dt=previous?Math.min(.05,(time-previous)/1000):0;previous=time
    if(!document.hidden){if(claw)clawFrame(dt);else skateFrame(dt)}
    if(!done)frame=requestAnimationFrame(tick)
  }
  function command(action:string){
    if(action==='exit'){dialog.close();return}
    if(action==='hear'){hooks.voice(lastCue);return}
    if(action==='again'&&done){course=(course+1)%courses.length;start();return}
    if(done)return
    if(claw&&elapsed<0){
      if(action==='left')slot=Math.max(0,slot-1)
      if(action==='right')slot=Math.min(2,slot+1)
      if(action==='grab'){
        const payment=spendCoins(walletPrices.clawPlay,'玩一次抓娃娃')
        if(!payment.ok){
          done=true
          const result=node('.arc-result')
          result.hidden=false
          result.innerHTML=`<b>还差 ${payment.missing} 🪙</b>`+earnCoinsButton()
          node('.arc-controls').innerHTML=button('exit','先回去',icon('check',23))
          speak('fatBunnyNeedCoins')
          return
        }
        node('.arc-count').textContent=`已付 ${walletPrices.clawPlay} 🪙 · 余额 ${payment.balance} 🪙`
        elapsed=0;dialog.querySelectorAll<HTMLButtonElement>('.arc-controls button').forEach(btn=>btn.disabled=true)
      }
    }
    if(!claw){if(action==='up')lane=Math.max(0,lane-1);if(action==='down')lane=Math.min(2,lane+1)}
  }
  dialog.addEventListener('click',event=>{
    const target=(event.target as Element).closest<HTMLElement>('[data-arc],[data-select],[data-lane]')
    if(!target)return
    if(target.dataset.arc)command(target.dataset.arc)
    if(!done && elapsed<0 && target.dataset.select!==undefined)slot=Number(target.dataset.select)
    if(!done && target.dataset.lane!==undefined)lane=Number(target.dataset.lane)
  },listen)
  const keyActions:Record<string,string>=claw?{ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'}:{ArrowUp:'up',w:'up',ArrowDown:'down',s:'down'}
  dialog.addEventListener('keydown',event=>{
    if(event.ctrlKey||event.altKey||event.metaKey||done)return
    const action=keyActions[event.key]
    if(action){event.preventDefault();if(!event.repeat)command(action)}
    if(claw&&event.key===' '&&!(event.target as Element).closest('[data-arc="exit"],[data-arc="hear"]')){event.preventDefault();if(!event.repeat)command('grab')}
  },listen)
  start()
  return ()=>{controller.abort();cancelAnimationFrame(frame);dialog.classList.remove('arc-dialog');dialog.removeAttribute('aria-label')}
}
