import {playFoley} from './foley'
import {tapNote} from './music'
import {bindSwirlBowl} from './tactile'
import type {Cue} from './voice'

export type PrepJob='train'|'boat'|'balloon'|'windmill'|'beacon'
export type PrepDefinition={
  id:string
  name:string
  icon:string
  cue:Cue
}

export const PREP_GAMES:Record<PrepJob,readonly [PrepDefinition,PrepDefinition]>={
  train:[
    {id:'train-parcels',name:'装包裹',icon:'📦',cue:'prep-train-parcels'},
    {id:'train-tracks',name:'铺铁轨',icon:'🛤️',cue:'prep-train-tracks'},
  ],
  boat:[
    {id:'boat-letters',name:'分信件',icon:'✉️',cue:'prep-boat-letters'},
    {id:'boat-route',name:'点浮标画航线',icon:'⛵',cue:'prep-boat-route'},
  ],
  balloon:[
    {id:'balloon-clouds',name:'云朵配对',icon:'☁️',cue:'prep-balloon-clouds'},
    {id:'balloon-stars',name:'按住升气球',icon:'🎈',cue:'prep-balloon-stars'},
  ],
  windmill:[
    {id:'windmill-fruit',name:'摆果干',icon:'🍎',cue:'prep-windmill-fruit'},
    {id:'windmill-turn',name:'画圈转风车',icon:'🌬️',cue:'prep-windmill-turn'},
  ],
  beacon:[
    {id:'beacon-listen',name:'听声音找图',icon:'👂',cue:'prep-beacon-listen'},
    {id:'beacon-records',name:'自由排节目单',icon:'🎵',cue:'prep-beacon-records'},
  ],
}

export const prepImage=(id:string)=>import.meta.env.BASE_URL+'prep/'+id+'.webp'
export const restJobIcon=(job:string)=>import.meta.env.BASE_URL+'prep/icon-'+job+'.webp'

type Options={
  job:PrepJob
  game:number
  rounds:number
  sound:()=>boolean
  voice:(cue:Cue)=>void
  onComplete:()=>void
}

const matchGames:Record<string,{sample:string;options:string[];names:string[];target:string;notes?:string[]}>= {
  'train-parcels':{sample:'📦',options:['●','▲','■'],names:['圆形车厢','三角形车厢','方形车厢'],target:'包裹'},
  'train-tracks':{sample:'🛤️',options:['━','╰','╮'],names:['直铁轨','左弯铁轨','右弯铁轨'],target:'缺口'},
  'boat-letters':{sample:'✉️',options:['🐻','🐱','🦆'],names:['小熊邮箱','小猫邮箱','小鸭邮箱'],target:'信封邮票'},
  'balloon-clouds':{sample:'🎈',options:['☁️','🌥️','🌤️'],names:['白云','轻云','太阳云'],target:'云朵'},
  'windmill-fruit':{sample:'🧺',options:['🍎','🍊','🍐'],names:['苹果晒垫','橘子晒垫','梨晒垫'],target:'果篮'},
  'beacon-listen':{sample:'📻',options:['🥁','🔔','🐦'],names:['小鼓','铃铛','小鸟'],target:'声音',notes:['drum','bell','chirp']},
}

export function mountRestPrep(host:HTMLElement,options:Options){
  const definition=PREP_GAMES[options.job][options.game]??PREP_GAMES[options.job][0]
  const controller=new AbortController()
  let finished=false,step=0,round=0,renderTimer=0
  const rounds=Math.max(1,Math.min(4,options.rounds))
  const cleanup=()=>{
    controller.abort()
    window.clearTimeout(renderTimer)
  }
  const complete=()=>{
    if(finished)return
    finished=true
    playFoley('sparkle',options.sound())
    cleanup()
    options.onComplete()
  }
  const shell=(content:string,progress:number,total:number)=>{
    host.innerHTML=`<div class="prep-game" style="background-image:linear-gradient(rgba(255,252,240,.82),rgba(255,250,232,.94)),url('${prepImage(definition.id)}')">
      <div class="prep-game-title"><span>${definition.icon}</span><b>${definition.name}</b><button type="button" class="prep-hear" aria-label="再听玩法">👂</button></div>
      <div class="prep-progress" aria-label="准备进度">${Array.from({length:total},(_,i)=>`<i class="${i<progress?'lit':''}"></i>`).join('')}</div>
      <div class="prep-play-area">${content}</div>
      <button type="button" class="prep-early">准备好了，直接出发 ➜</button>
    </div>`
    host.querySelector<HTMLButtonElement>('.prep-hear')!.addEventListener('click',()=>options.voice(definition.cue),{signal:controller.signal})
    host.querySelector<HTMLButtonElement>('.prep-early')!.addEventListener('click',complete,{signal:controller.signal})
  }
  const advance=(total:number,render:()=>void)=>{
    if(finished)return
    step++
    playFoley('snap',options.sound())
    if(step>=total){complete();return}
    window.clearTimeout(renderTimer)
    renderTimer=window.setTimeout(render,180)
  }

  function matching(){
    const config=matchGames[definition.id]
    const total=rounds
    let target=0
    function render(){
      target=(target+1+Math.floor(Math.random()*2))%3
      shell(`<div class="prep-match-sample"><small>看 ${config.target}</small><b>${config.sample}<i>${config.options[target]}</i></b></div>
        <div class="prep-match-options">${config.options.map((art,index)=>`<button type="button" data-match="${index}" aria-label="${config.names[index]}"><span>${art}</span><b>${config.names[index]}</b></button>`).join('')}</div>`,step,total)
      host.querySelectorAll<HTMLButtonElement>('[data-match]').forEach(button=>button.addEventListener('click',()=>{
        if(Number(button.dataset.match)!==target){
          button.classList.remove('prep-nope');void button.offsetWidth;button.classList.add('prep-nope')
          playFoley('wood',options.sound())
          options.voice('prepTryAgain')
          return
        }
        advance(total,render)
      },{signal:controller.signal}))
      if(config.notes&&options.sound())tapNote(config.notes[target])
    }
    render()
  }

  function route(){
    const perRound=3,totalActions=rounds*perRound
    function render(){
      const local=step%perRound
      const progress=step/totalActions
      shell(`<div class="prep-route" style="--sail:${12+progress*72}%">
        <span class="prep-route-boat">⛵</span>
        ${[0,1,2].map(index=>`<button type="button" class="prep-buoy buoy-${index}" data-buoy="${index}" ${index===local?'':'disabled'} aria-label="第${index+1}个浮标">${index+1}</button>`).join('')}
      </div>`,Math.floor(step/perRound),rounds)
      host.querySelector<HTMLButtonElement>(`[data-buoy="${local}"]`)!.addEventListener('click',()=>advance(totalActions,render),{signal:controller.signal})
    }
    render()
  }

  function balloon(){
    const total=rounds
    let holdTimer=0,held=false
    function render(){
      shell(`<div class="prep-balloon-stars">${Array.from({length:total},(_,index)=>`<span class="${index<step?'lit':''}">⭐</span>`).join('')}</div>
        <button type="button" class="prep-hold-balloon" aria-label="按住气球充气，轻点也可以"><span>🎈</span><b>按住充气 / 轻点</b></button>`,step,total)
      const button=host.querySelector<HTMLButtonElement>('.prep-hold-balloon')!
      button.addEventListener('pointerdown',()=>{
        held=false;button.classList.add('holding')
        window.clearTimeout(holdTimer)
        holdTimer=window.setTimeout(()=>{held=true;button.classList.remove('holding');advance(total,render)},480)
      },{signal:controller.signal})
      button.addEventListener('pointerup',()=>{button.classList.remove('holding');window.clearTimeout(holdTimer)},{signal:controller.signal})
      button.addEventListener('click',()=>{
        if(held){held=false;return}
        window.clearTimeout(holdTimer);button.classList.remove('holding');advance(total,render)
      },{signal:controller.signal})
    }
    render()
  }

  function windmill(){
    const total=rounds
    shell(`<button type="button" class="prep-windmill" aria-label="画圈转动风车，轻点也可以"><span class="prep-blades">✣</span><b>画圈 / 轻点</b></button>`,step,total)
    const wheel=host.querySelector<HTMLButtonElement>('.prep-windmill')!
    const blades=host.querySelector<HTMLElement>('.prep-blades')!
    bindSwirlBowl({bowl:wheel,spoon:blades,signal:controller.signal,foley:kind=>playFoley(kind,options.sound()),onStep:()=>{
      step++
      if(step>=total)complete()
      else host.querySelectorAll('.prep-progress i').forEach((dot,index)=>dot.classList.toggle('lit',index<step))
    }})
    wheel.addEventListener('click',()=>{
      if(finished)return
      step++
      playFoley('swirl',options.sound())
      if(step>=total)complete()
      else host.querySelectorAll('.prep-progress i').forEach((dot,index)=>dot.classList.toggle('lit',index<step))
    },{signal:controller.signal})
  }

  function records(){
    const icons=['⭐','💗','🌿'],colors=['#6296c3','#db849d','#72a276']
    const picked=new Set<number>()
    function render(){
      shell(`<div class="prep-record-slots">${[0,1,2].map(index=>`<span>${picked.has(index)?icons[index]:'＋'}</span>`).join('')}</div>
        <div class="prep-records">${icons.map((icon,index)=>`<button type="button" data-record="${index}" style="--record:${colors[index]}" ${picked.has(index)?'disabled':''} aria-label="${['星星唱片','爱心唱片','树叶唱片'][index]}">${icon}</button>`).join('')}</div>
        <p>怎么排都好听！</p>`,round,rounds)
      host.querySelectorAll<HTMLButtonElement>('[data-record]').forEach(button=>button.addEventListener('click',()=>{
        const index=Number(button.dataset.record)
        if(picked.has(index))return
        picked.add(index)
        playFoley('pop',options.sound())
        if(picked.size===3){
          round++
          if(round>=rounds){complete();return}
          picked.clear()
        }
        render()
      },{signal:controller.signal}))
    }
    render()
  }

  if(definition.id==='boat-route')route()
  else if(definition.id==='balloon-stars')balloon()
  else if(definition.id==='windmill-turn')windmill()
  else if(definition.id==='beacon-records')records()
  else matching()
  options.voice(definition.cue)
  return cleanup
}
