import {playFoley} from './foley'
import {tapNote} from './music'
import {bindSwirlBowl} from './tactile'
import {bindDragToTargets, bindPathTrace} from './gesture'
import { shopArt } from './shop-art'
import { popIn } from './motion'
import { spawnBurst } from './tactile'
import type {Cue} from './voice'

export type PrepJob='train'|'boat'|'balloon'|'windmill'|'beacon'
export type PrepDefinition={id:string;name:string;icon:string;cue:Cue}

export const PREP_GAMES:Record<PrepJob,readonly [PrepDefinition,PrepDefinition]>={
  train:[
    {id:'train-parcels',name:'装包裹',icon:'parcel',cue:'prep-train-parcels'},
    {id:'train-tracks',name:'铺铁轨',icon:'railTrack',cue:'prep-train-tracks'},
  ],
  boat:[
    {id:'boat-letters',name:'分信件',icon:'envelope',cue:'prep-boat-letters'},
    {id:'boat-route',name:'点浮标画航线',icon:'boat',cue:'prep-boat-route'},
  ],
  balloon:[
    {id:'balloon-clouds',name:'云朵配对',icon:'cloud',cue:'prep-balloon-clouds'},
    {id:'balloon-stars',name:'按住升气球',icon:'balloon',cue:'prep-balloon-stars'},
  ],
  windmill:[
    {id:'windmill-fruit',name:'摆果干',icon:'apple',cue:'prep-windmill-fruit'},
    {id:'windmill-turn',name:'画圈转风车',icon:'wind',cue:'prep-windmill-turn'},
  ],
  beacon:[
    {id:'beacon-listen',name:'听声音找图',icon:'ear',cue:'prep-beacon-listen'},
    {id:'beacon-records',name:'自由排节目单',icon:'musicNote',cue:'prep-beacon-records'},
  ],
}

export const prepImage=(id:string)=>import.meta.env.BASE_URL+'prep/'+id+'.webp'
export const restJobIcon=(job:string)=>import.meta.env.BASE_URL+'prep/icon-'+job+'.webp'

type Options={job:PrepJob;game:number;rounds:number;sound:()=>boolean;voice:(cue:Cue)=>void;onComplete:()=>void}
type XY=[number,number]

const hit=(id:string,label:string,[x,y]:XY,width=20,height=22,content='',cls='')=>
  `<button type="button" class="scene-hit ${cls}" data-hit="${id}" data-town="${id}" aria-label="${label}" style="left:${x}%;top:${y}%;width:${width}%;height:${height}%">${content}</button>`

const twoStepGames:Record<string,{icons:string[];names:string[];sources:XY[];targets:XY[]}>= {
  'train-parcels':{
    icons:['●','▲','■'],names:['圆形包裹','三角包裹','方形包裹'],
    sources:[[39,40],[35,80],[55,80]],targets:[[39,52],[55,52],[70,50]],
  },
  'boat-letters':{
    icons:['bear','cat','duck'],names:['小熊信件','小猫信件','小鸭信件'],
    sources:[[38,72],[52,79],[74,79]],targets:[[40,43],[58,43],[79,43]],
  },
  'balloon-clouds':{
    icons:['●','▬','♣'],names:['圆云朵','长云朵','三瓣云朵'],
    sources:[[31,81],[50,81],[69,81]],targets:[[25,25],[54,31],[79,25]],
  },
  'windmill-fruit':{
    icons:['apple','orangeFruit','pear'],names:['苹果果篮','橘子果篮','梨果篮'],
    sources:[[17,84],[50,84],[81,84]],targets:[[18,58],[49,58],[79,58]],
  },
}

export function mountRestPrep(host:HTMLElement,options:Options){
  const definition=PREP_GAMES[options.job][options.game]??PREP_GAMES[options.job][0]
  const controller=new AbortController()
  const rounds=Math.max(1,Math.min(4,options.rounds))
  let finished=false,advancing=false,step=0,round=0,renderTimer=0
  const cleanup=()=>{controller.abort();window.clearTimeout(renderTimer)}
  const complete=()=>{
    if(finished)return
    finished=true
    playFoley('sparkle',options.sound())
    const box=host.getBoundingClientRect()
    spawnBurst(host.closest<HTMLElement>('dialog')??host,box.left+box.width/2,box.top+Math.min(130,box.height/2),'sparkle')
    cleanup();options.onComplete()
  }
  const sceneId=definition.id==='boat-route'||definition.id==='balloon-stars'?definition.id+'-play':definition.id
  const scene=(content:string)=>`<div class="prep-scene" style="background-image:url('${prepImage(sceneId)}')">${content}</div>`
  const shell=(content:string,progress:number,total:number)=>{
    host.innerHTML=`<div class="prep-game">
      <div class="prep-game-title"><span class="prep-title-icon"><img src="${restJobIcon(options.job)}" alt=""></span><b>${definition.name}</b><button type="button" class="prep-hear" aria-label="再听玩法">${shopArt('ear')}</button></div>
      <div class="prep-progress" aria-label="准备进度">${Array.from({length:total},(_,i)=>`<i class="${i<progress?'lit':''}"></i>`).join('')}</div>
      <div class="prep-play-area">${content}</div>
      <button type="button" class="prep-early">准备好了，直接出发 ➜</button>
    </div>`
    host.querySelector<HTMLButtonElement>('.prep-hear')!.addEventListener('click',()=>options.voice(definition.cue),{signal:controller.signal})
    host.querySelector<HTMLButtonElement>('.prep-early')!.addEventListener('click',complete,{signal:controller.signal})
    popIn(host.querySelector('.prep-play-area')??host,.985)
  }
  const retry=(button:HTMLButtonElement)=>{
    button.classList.remove('scene-nope');void button.offsetWidth;button.classList.add('scene-nope')
    playFoley('wood',options.sound());options.voice('prepTryAgain')
  }
  const advance=(total:number,render:()=>void)=>{
    if(finished||advancing)return
    advancing=true;step++;playFoley('snap',options.sound())
    if(step>=total){complete();return}
    window.clearTimeout(renderTimer)
    renderTimer=window.setTimeout(()=>{advancing=false;render()},220)
  }

  function twoStep(){
    const config=twoStepGames[definition.id]
    let selected=false
    function render(){
      const target=step%3
      const source=hit('source',config.names[target],config.sources[target],21,23,
        `<span class="scene-source-token">${shopArt(config.icons[target])}</span>`,selected?'scene-selected':'scene-source-active')
      const targets=config.targets.map((point,index)=>hit('target'+index,config.names[index]+'的位置',point,22,25,
        selected?`<span class="scene-target-token">${shopArt(config.icons[index])}</span>`:'',selected?'scene-target-active':'scene-target-waiting')).join('')
      shell(scene(source+targets+`<div class="scene-caption">${selected?'再点图片里一样的地方':'先点发光的图片'}</div>`),step,rounds)
      const sourceButton=host.querySelector<HTMLButtonElement>('[data-hit=source]')!
      sourceButton.addEventListener('click',()=>{
        if(selected)return
        selected=true;playFoley('pop',options.sound());render()
      },{signal:controller.signal})
      host.querySelectorAll<HTMLButtonElement>('[data-hit^=target]').forEach(button=>button.addEventListener('click',()=>{
        if(!selected)return
        if(Number(button.dataset.hit!.slice(6))!==target){retry(button);return}
        advance(rounds,render)
      },{signal:controller.signal}))
      bindDragToTargets({root:host,sourcesSelector:'[data-hit=source]',targetsSelector:'[data-hit^=target]',
        signal:controller.signal,foley:kind=>playFoley(kind,options.sound()),
        onDrop:(_id,hot)=>{
          const index=Number(hot.slice(6))
          if(index!==target){const miss=host.querySelector<HTMLButtonElement>('[data-hit="'+hot+'"]');if(miss)retry(miss);return}
          advance(rounds,render)
        }})
    }
    render()
  }

  function tracks(){
    const gaps:XY[]=[[62,36],[30,52],[79,54]],pieces:XY[]=[[29,82],[51,81],[76,82]]
    const icons=['━','╰','╮'],names=['直铁轨','左弯铁轨','右弯铁轨']
    function render(){
      const gap=step%3
      const gapArt=`<span class="scene-gap" data-town="gap" style="left:${gaps[gap][0]}%;top:${gaps[gap][1]}%">${icons[gap]}</span>`
      const pieceArt=pieces.map((point,index)=>hit('piece'+index,names[index],point,22,20,`<span>${icons[index]}</span>`,'scene-track-piece')).join('')
      shell(scene(gapArt+pieceArt+`<div class="scene-caption">点一块合适的铁轨，放进发光缺口</div>`),step,rounds)
      host.querySelectorAll<HTMLButtonElement>('[data-hit^=piece]').forEach(button=>button.addEventListener('click',()=>{
        if(Number(button.dataset.hit!.slice(5))!==gap){retry(button);return}
        advance(rounds,render)
      },{signal:controller.signal}))
      bindDragToTargets({root:host,sourcesSelector:'[data-hit^=piece]',targetsSelector:'.scene-gap',
        signal:controller.signal,foley:kind=>playFoley(kind,options.sound()),
        onDrop:(_id,_hot)=>{
          const index=Number(_id.slice(5))
          if(index!==gap){const miss=host.querySelector<HTMLButtonElement>('[data-hit="piece'+index+'"]');if(miss)retry(miss);return}
          advance(rounds,render)
        }})
    }
    render()
  }

  function route(){
    const points:XY[]=[[35,43],[60,64],[67,33]],boatPoints:XY[]=[[15,74],[35,52],[59,69],[79,37]]
    const totalActions=rounds*3
    function render(){
      const local=step%3
      const boat=boatPoints[Math.min(step,3)]
      const boatArt=`<img class="scene-moving-boat" src="${restJobIcon('boat')}" alt="" style="left:${boat[0]}%;top:${boat[1]}%">`
      const buoys=points.map((point,index)=>hit('buoy'+index,`第${index+1}个浮标`,point,15,19,
        `<span>${index+1}</span>`,index===local?'scene-next-buoy':'scene-wait-buoy')).join('')
      shell(scene(boatArt+buoys),Math.floor(step/3),rounds)
      host.querySelectorAll<HTMLButtonElement>('[data-hit^=buoy]').forEach(button=>button.addEventListener('click',()=>{
        if(Number(button.dataset.hit!.slice(4))!==local){retry(button);return}
        advance(totalActions,render)
      },{signal:controller.signal}))
      const sea=host.querySelector<HTMLElement>('.prep-scene')
      if(sea)bindPathTrace({surface:sea,path:boatPoints,signal:controller.signal,
        onProgress:()=>{},onReach:index=>{if(index===local)advance(totalActions,render)},
        onTap:point=>{
          let best=0,distance=Infinity
          points.forEach((stop,i)=>{const d=Math.hypot(stop[0]-point[0],stop[1]-point[1]);if(d<distance){distance=d;best=i}})
          if(best===local)advance(totalActions,render)
        },
        stops:boatPoints.slice(1).map((_,i)=>i/boatPoints.length)})
    }
    render()
  }

  function balloon(){
    const positions:XY[]=[[24,60],[55,56],[72,43],[86,25]]
    let holdTimer=0,held=false
    function render(){
      const position=positions[Math.min(step,positions.length-1)]
      const stars=positions.slice(1).map((point,index)=>`<span class="scene-star ${index<step?'lit':''}" style="left:${point[0]}%;top:${point[1]}%">★</span>`).join('')
      const balloonArt=`<button type="button" class="scene-balloon-control" aria-label="按住气球充气，轻点也可以" style="left:${position[0]}%;top:${position[1]}%"><img src="${restJobIcon('balloon')}" alt=""><b>按住 / 轻点</b></button>`
      shell(scene(stars+balloonArt),step,rounds)
      const button=host.querySelector<HTMLButtonElement>('.scene-balloon-control')!
      button.addEventListener('pointerdown',()=>{
        held=false;button.classList.add('holding');window.clearTimeout(holdTimer)
        holdTimer=window.setTimeout(()=>{held=true;button.classList.remove('holding');advance(rounds,render)},480)
      },{signal:controller.signal})
      button.addEventListener('pointerup',()=>{button.classList.remove('holding');window.clearTimeout(holdTimer)},{signal:controller.signal})
      button.addEventListener('click',()=>{
        if(held){held=false;return}
        window.clearTimeout(holdTimer);button.classList.remove('holding');advance(rounds,render)
      },{signal:controller.signal})
    }
    render()
  }

  function windmill(){
    const rotor='<div class="scene-rotor"><i></i><i></i><i></i><i></i><b></b></div>'
    const wheel='<button type="button" class="scene-rotor-hit" aria-label="在风车上画圈，轻点也可以"></button>'
    shell(scene(rotor+wheel+'<div class="scene-caption">在风车上画圈，也可以轻点</div>'),0,rounds)
    const button=host.querySelector<HTMLButtonElement>('.scene-rotor-hit')!
    const rotorEl=host.querySelector<HTMLElement>('.scene-rotor')!
    const turn=()=>{
      if(finished||advancing)return
      advancing=true;step++;playFoley('swirl',options.sound())
      rotorEl.style.rotate=(step*120)+'deg'
      host.querySelectorAll('.prep-progress i').forEach((dot,index)=>dot.classList.toggle('lit',index<step))
      if(step>=rounds){complete();return}
      window.clearTimeout(renderTimer);renderTimer=window.setTimeout(()=>{advancing=false},180)
    }
    bindSwirlBowl({bowl:button,spoon:rotorEl,signal:controller.signal,foley:kind=>playFoley(kind,options.sound()),onStep:turn})
    button.addEventListener('click',turn,{signal:controller.signal})
  }

  function listen(){
    const points:XY[]=[[39,42],[60,42],[80,42]],icons=['redDrum','bell','bluebird'],names=['小鼓','铃铛','小鸟'],notes=['drum','bell','chirp']
    function render(){
      const target=step%3
      const cards=points.map((point,index)=>hit('sound'+index,names[index],point,20,31,`<span>${shopArt(icons[index])}</span>`,'scene-sound-card')).join('')
      shell(scene(cards+'<button type="button" class="scene-radio-replay" aria-label="再听声音">'+shopArt('radio')+shopArt('ear')+'</button>'),step,rounds)
      const play=()=>{if(options.sound())tapNote(notes[target])}
      host.querySelector<HTMLButtonElement>('.scene-radio-replay')!.addEventListener('click',play,{signal:controller.signal})
      host.querySelectorAll<HTMLButtonElement>('[data-hit^=sound]').forEach(button=>button.addEventListener('click',()=>{
        if(Number(button.dataset.hit!.slice(5))!==target){retry(button);play();return}
        advance(rounds,render)
      },{signal:controller.signal}))
      play()
    }
    render()
  }

  function records(){
    const icons=['star','heart','leaf'],colors=['#6296c3','#db849d','#72a276']
    const sources:XY[]=[[36,80],[53,80],[71,80]],slots:XY[]=[[43,45],[56,45],[69,45]]
    const picked=new Set<number>(),order:(number|undefined)[]=[undefined,undefined,undefined]
    function place(index:number,slot:number){
      if(slot<0||picked.has(index)||order[slot]!==undefined)return
      picked.add(index);order[slot]=index;playFoley('pop',options.sound())
      if(order.filter(v=>v!==undefined).length===3){
        round++
        if(round>=rounds){complete();return}
        picked.clear();order[0]=order[1]=order[2]=undefined
      }
      render()
    }
    function render(){
      const slotArt=slots.map((point,index)=>{
        const record=order[index]
        return `<span class="scene-record-slot${record===undefined?'':' filled'}" data-town="slot${index}" style="left:${point[0]}%;top:${point[1]}%;--record:${record===undefined?'#fff6cf':colors[record]}">${record===undefined?'':shopArt(icons[record])}</span>`
      }).join('')
      const discs=sources.map((point,index)=>hit('record'+index,['星星唱片','爱心唱片','树叶唱片'][index],point,17,22,
        `<span style="--record:${colors[index]}">${picked.has(index)?'✓':shopArt(icons[index])}</span>`,picked.has(index)?'scene-record-picked':'scene-record')).join('')
      shell(scene(slotArt+discs+'<div class="scene-caption">把三张唱片拖到唱片架上，怎么排都好听</div>'),round,rounds)
      host.querySelectorAll<HTMLButtonElement>('[data-hit^=record]').forEach(button=>button.addEventListener('click',()=>{
        const index=Number(button.dataset.hit!.slice(6))
        if(picked.has(index))return
        place(index,order.findIndex(v=>v===undefined))
      },{signal:controller.signal}))
      bindDragToTargets({root:host,sourcesSelector:'[data-hit^=record]',targetsSelector:'.scene-record-slot',
        signal:controller.signal,foley:kind=>playFoley(kind,options.sound()),
        onDrop:(id,hot)=>place(Number(id.slice(6)),Number(hot.slice(4)))})
    }
    render()
  }

  if(definition.id==='train-tracks')tracks()
  else if(definition.id==='boat-route')route()
  else if(definition.id==='balloon-stars')balloon()
  else if(definition.id==='windmill-turn')windmill()
  else if(definition.id==='beacon-listen')listen()
  else if(definition.id==='beacon-records')records()
  else twoStep()
  options.voice(definition.cue)
  return cleanup
}
