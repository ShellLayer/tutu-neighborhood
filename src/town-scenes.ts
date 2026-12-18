import { tileArt, homeArt, materialArt, toyArt } from './picnic-art'
import { card, shuffle, craftPicture, craftLayout, craftMaterial, saveCreation, type TownTable } from './town-table'
import { pictureGames } from './town-games'
import { bindDragToTargets, bindPathTrace, bindPour, bindStretch } from './gesture'
import { bindPullUp, bindScrubSurface } from './tactile'

type Key=keyof typeof pictureGames
export function makeArt(t:TownTable,key:Key){
  const game=pictureGames[key],pieces=new Map<number,number>()
  const history:Map<number,number>[]=[]
  let tool=0
  const art=()=>craftPicture(key,[...pieces.values()],[...pieces.keys()])
  function render(){
    const layout=craftLayout(key)
    const targets=layout.map(([x,y],i)=>'<button type="button" data-town="slot'+i+'" data-drop="slot'+i+'" aria-label="放在位置'+(i+1)+'" class="art-slot'+(pieces.has(i)?' filled':'')+'" style="left:'+x+'%;top:'+y+'%">'+(pieces.has(i)?'':'＋')+'</button>').join('')
    const tools=game.pieces.map((v,i)=>'<button type="button" class="town-card'+(i===tool?' in-hand':'')+'" aria-pressed="'+(i===tool)+'" data-town="'+i+'" aria-label="'+v[1]+'"><i>'+craftMaterial(key,i)+'</i><b>'+v[1]+'</b></button>').join('')
    const next=pieces.size>=3?'keep':'slot'+(layout.findIndex((_,i)=>!pieces.has(i)))
    t.view('把材料拖到画纸上，也可以点一点','<div class="craft-desk"><div class="craft-mat" aria-hidden="true"></div>'+art()+targets+'</div>',
      tools+card('undo',['↶','退一步'],!history.length)+card('keep',['📒','收进作品盒'],!pieces.size),undefined,next)
  }
  function place(index:number,material:number,at?:{x:number,y:number}){
    if(pieces.get(index)===material)return
    history.push(new Map(pieces));pieces.set(index,material);tool=material
    t.foley('snap')
    if(at)t.burst(at.x,at.y,'sparkle')
    render()
  }
  render();t.voice(key==='braveSticker'?'try-braveSticker':'putHere')
  t.listen(id=>{
    if(/^[012]$/.test(id)){tool=Number(id);render();return}
    if(id==='undo'&&history.length){
      const previous=history.pop()!;pieces.clear();previous.forEach((v,k)=>pieces.set(k,v));render();return
    }
    if(/^slot[0-5]$/.test(id)){place(Number(id.slice(4)),tool);return}
    if(id==='keep'&&pieces.size){
      t.finish(game.result,art(),key==='braveSticker'?'starAward':'playDone',()=>saveCreation(t,key,pieces))
    }
  })
  bindDragToTargets({root:t.root,sourcesSelector:'button[data-town="0"],button[data-town="1"],button[data-town="2"]',
    targetsSelector:'.art-slot',signal:t.signal,foley:t.foley,
    onDrop:(id,target,x,y)=>place(Number(target.slice(4)),Number(id),{x,y})})
}

const findCovers:Partial<Record<Key,string>>={
  pineFind:'leaves',butterflies:'leaves',gardenBugs:'leaves',spotNest:'leaves',findFlower:'leaves',
  sandShells:'sand',findKite:'clouds',artHunt:'paper',bronzeFind:'dust',reefFind:'water',
  findPillow:'paper',oldPhotos:'paper',roofShapes:'paper',findBook:'paper',sortFruit:'paper'
}
export function findInScene(t:TownTable,key:Key){
  const game=pictureGames[key],order=shuffle([0,1,2]),found:number[]=[]
  const cover=findCovers[key]??'paper'
  function picture(symbol:string,art?:string){
    if(key==='findPillow')return '<span class="pillow-pattern">'+homeArt('pillow')+'<b>'+tileArt(symbol,art)+'</b></span>'
    if(key==='findKite')return '<span class="kite-pattern">'+tileArt('🪁')+'<b>'+tileArt(symbol,art)+'</b></span>'
    return tileArt(symbol,art)
  }
  const positions=shuffle([[18,39],[68,25],[42,66],[80,69],[27,75],[48,31]]).slice(0,3)
  function bindLens(){
    const field=t.stage.querySelector<HTMLElement>('.find-field')
    if(!field)return
    const box=field.getBoundingClientRect()
    field.style.setProperty('--lens-x',(box.width*.5)+'px')
    field.style.setProperty('--lens-y',(box.height*.45)+'px')
    field.querySelector('.find-lens')?.classList.add('visible','pulse')
    const lens=(event:PointerEvent)=>{
      const box=field.getBoundingClientRect()
      field.style.setProperty('--lens-x',(event.clientX-box.left)+'px')
      field.style.setProperty('--lens-y',(event.clientY-box.top)+'px')
      field.querySelector('.find-lens')?.classList.add('visible')
      field.querySelector('.find-lens')?.classList.remove('pulse')
    }
    field.addEventListener('pointermove',lens,{signal:t.stepSignal()})
    field.addEventListener('pointerdown',lens,{signal:t.stepSignal()})
  }
  function show(retry=false){
    const goal=order[found.length],tile=game.pieces[goal]
    const objects=game.pieces.map(([symbol,name,art],i)=>{
      const [x,y]=positions[i]
      return '<button type="button" class="find-object" data-town="'+i+'" aria-label="'+name+'" style="left:'+x+'%;top:'+y+'%"'+(found.includes(i)?' disabled':'')+'>'+picture(symbol,art)+'</button>'
    }).join('')
    const sample='<div class="find-sample"><b aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30"><circle cx="10" cy="10" r="6.4" fill="#cfeaff" stroke="#7a5a2e" stroke-width="2"/><path d="M15 15l5 5" stroke="#7a5a2e" stroke-width="3" stroke-linecap="round"/></svg></b>'+picture(tile[0],tile[2])+'</div>'
    const collection='<div class="found-items" role="group" data-drop="tray" data-town="tray" aria-label="把找到的东西放进来">'+found.map(i=>picture(game.pieces[i][0],game.pieces[i][2])).join('')+'</div>'
    t.view(retry?'再看看这个样子':'用放大镜找一找，把找到的东西拖进小托盘',
      '<div class="find-field" data-cover="'+cover+'">'+sample+objects+collection+
      '<div class="find-cover '+cover+'" aria-hidden="true"></div><div class="find-lens" aria-hidden="true"></div></div>',
      '',found.length,String(goal))
    bindLens()
    bindDragToTargets({root:t.root,sourcesSelector:'.find-object',targetsSelector:'.found-items',
      signal:t.stepSignal(),foley:t.foley,onDrop:(id)=>collect(Number(id))})
  }
  function collect(i:number){
    if(found.includes(i))return
    if(i!==order[found.length]){show(true);return}
    found.push(i)
    if(found.length<3){show();return}
    t.finish(game.result,'<div class="specimen-tray">'+found.map(n=>'<i>'+picture(game.pieces[n][0],game.pieces[n][2])+'</i>').join('')+'</div>','playDone')
  }
  show();t.voice('lookAround')
  t.listen(id=>{
    if(!/^[012]$/.test(id))return
    collect(Number(id))
  })
}

const sequences={
  washHands:[['👐🏻','🫧','👐🏻','🙌🏻'],['🫧','💦','✨']],
  layQuilt:[['🛏️','🛏️','🧸','🛌'],['🟨','🧸','💤']],
  growGreens:[['🟫','🌱','🪴','🥬'],['🌱','💦','🧺']],
  waterFlowers:[['🪴','🪴','🌱','🌷'],['🌱','💦','🌷']],
  ticket:[['🏥','🎫','🧸','🧑🏻‍⚕️'],['🎫','🪑','🔔']],
  height:[['🧸','🧸','📏','🧸'],['🐾','📏','⭐']],
  stretchNoodles:[['🌾','🟡','〰️','🍜'],['🤲','〰️','🥢']]
} as const
const gestures:Partial<Record<keyof typeof sequences,('scrub'|'pour'|'pull'|'stretch'|'drag')[]>>={
  washHands:['scrub','drag','scrub'],
  layQuilt:['drag','drag','pull'],
  growGreens:['drag','pour','drag'],
  waterFlowers:['drag','pour','drag'],
  ticket:['drag','drag','drag'],
  height:['drag','pull','drag'],
  stretchNoodles:['scrub','stretch','drag']
}
export function changeScene(t:TownTable,key:keyof typeof sequences){
  const game=pictureGames[key],[states,effects]=sequences[key]
  let step=0,held=false
  const stepGestures=gestures[key]??['drag','drag','drag']
  function tool(i:number){
    if(key==='washHands')return homeArt((['soap','tap','towel'] as const)[i])
    if((key==='growGreens'||key==='waterFlowers')&&i===1)return homeArt('can')
    if(key==='layQuilt'&&i!==1)return homeArt(i===0?'pillow':'quilt')
    return tileArt(game.pieces[i][0],game.pieces[i][2])
  }
  function drawing(done=false){
    const effect=held?game.pieces[step][0]:step?effects[step-1]:''
    let subject=tileArt(states[step])
    if(key==='growGreens'||key==='waterFlowers'){
      subject=homeArt((['soil','soil','plant',key==='growGreens'?'plant':'flowers'] as const)[step])
      if(step===1)subject+='<b class="seedling">'+materialArt('sprout')+'</b>'
    }
    if(key==='layQuilt'&&step)subject=homeArt('pillow')+(step>1?'<b class="tucked-bear">'+toyArt('bear')+'</b>':'')+
      (step===3?'<b class="bear-cover">'+homeArt('quilt')+'</b>':'')
    if(key==='height')subject=toyArt('bear')+(step>=2?'<b class="measure-stick"></b>':'')
    if(key==='stretchNoodles'&&step===2)subject='<b class="noodle-ribbons"></b>'
    return '<div class="process-scene process-'+key+'" data-stage="'+step+'"><div class="process-history">'+effects.slice(0,step).map(v=>'<i>'+v+'</i>').join('')+'</div>'+
      '<button type="button" class="work-object" data-town="apply" aria-label="'+(done?game.result:game.pieces[step][1])+'"'+(!held||done?' disabled':'')+'>'+
      '<span class="changing-object">'+subject+'</span><i class="tool-effect">'+(held?tool(step):(key==='stretchNoodles'&&effect==='🤲'?homeArt('hands'):tileArt(effect)))+'</i></button></div>'
  }
  function show(){
    const choices=game.pieces.map((v,i)=>'<button type="button" class="town-card'+(held&&step===i?' in-hand':'')+'" data-town="'+i+'" aria-label="'+v[1]+'"'+(i<step?' disabled':'')+'><i>'+tool(i)+'</i><b>'+v[1]+'</b></button>').join('')
    t.view(held?game.pieces[step][1]:'拿起需要的东西',drawing(),choices,step,held?'apply':String(step))
    if(held)bindStepGesture()
  }
  function applyStep(){
    if(!held)return
    held=false;step++
    if(step<3){show();return}
    t.finish(game.result,drawing(true),'playDone',()=>{
      if(key==='growGreens'){if(t.life.bag.greens>=99)return false;t.life.bag.greens++}
      return true
    })
  }
  function bindStepGesture(){
    const subject=t.stage.querySelector<HTMLElement>('[data-town="apply"]')
    if(!subject)return
    const toolButton=t.root.querySelector<HTMLElement>('[data-town="'+step+'"]')
    const signal=t.stepSignal()
    const kind=stepGestures[step]??'drag'
    if(kind==='scrub'){
      const surface=subject.parentElement??subject
      bindScrubSurface({surface,targetSelector:'[data-town="apply"]',toolHtml:toolButton?.innerHTML??'',
        burstKind:key==='washHands'?'bubble':'sparkle',foleyKind:key==='washHands'?'splash':'brush',
        signal,foley:t.foley,onHit:()=>applyStep()})
    }else if(kind==='pour'&&toolButton){
      bindPour({handle:toolButton,target:subject,signal,onPour:()=>{},onComplete:applyStep,foley:t.foley})
    }else if(kind==='pull'){
      bindPullUp({handle:subject,sheet:subject,signal,foley:t.foley,onComplete:applyStep})
    }else if(kind==='stretch'){
      bindStretch({handle:subject,signal,onStretch:amount=>subject.style.setProperty('--stretch',amount.toFixed(2)),onComplete:applyStep,foley:t.foley})
    }else if(toolButton){
      bindDragToTargets({root:t.root,sourcesSelector:'[data-town="'+step+'"]',targetsSelector:'[data-town="apply"]',
        signal,foley:t.foley,onDrop:applyStep})
    }
  }
  show();t.voice('takeSteps')
  t.listen(id=>{
    if(id===String(step)){held=true;show();return}
    if(id==='apply'&&held)applyStep()
  })
}
export function followScene(t:TownTable,key:Key){
  const game=pictureGames[key],stops=key==='flyKite'?[[19,70],[51,41],[79,22]]:key==='bubbles'?[[21,49],[48,24],[78,59]]:[[20,66],[50,29],[81,60]]
  const visited:number[]=[]
  let last=[10,74],before=last
  function scene(){
    const stopArt=(symbol:string,art?:string)=>key==='gearTrail'?materialArt('gear'):tileArt(symbol,art)
    const buttons=game.pieces.map(([symbol,name,art],i)=>'<button type="button" class="route-stop'+(visited.includes(i)?' reached':'')+'" aria-label="'+name+'" data-town="'+i+'" style="left:'+stops[i][0]+'%;top:'+stops[i][1]+'%"'+(visited.includes(i)?' disabled':'')+'>'+stopArt(symbol,art)+'</button>').join('')
    const trace=[[10,74],...visited.map(i=>stops[i])].map(s=>s.join(',')).join(' ')
    const whole=[[10,74],...stops].map(s=>s.join(',')).join(' ')
    const actor=key==='gearTrail'?'':tileArt(game.icon)
    const next=[0,1,2].find(i=>!visited.includes(i))
    const hand=next===undefined?'':'<span class="route-hand" aria-hidden="true" style="left:'+stops[next][0]+'%;top:'+stops[next][1]+'%">'+tileArt('🐰')+'</span>'
    return '<div class="route-field route-'+key+'"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
      '<polyline class="route-whole" points="'+whole+'" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>'+
      '<polyline class="route-trace" points="'+trace+'" fill="none" stroke="#ffbe4d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'+buttons+hand+
      '<div class="route-actor" style="--from-x:'+before[0]+'%;--from-y:'+before[1]+'%;left:'+last[0]+'%;top:'+last[1]+'%">'+actor+'</div></div>'
  }
  function visit(index:number){
    if(visited.includes(index))return
    visited.push(index);before=last;last=stops[index];show()
    if(visited.length===3)t.finish(game.result,scene(),'playDone')
  }
  function reach(index:number){
    if(visited.includes(index))return
    visited.push(index);before=last;last=stops[index]
    const field=t.stage.querySelector<HTMLElement>('.route-field')
    field?.querySelector('[data-town="'+index+'"]')?.classList.add('reached')
    const trace=field?.querySelector<SVGPolylineElement>('.route-trace')
    if(trace)trace.setAttribute('points',[[10,74],...visited.map(i=>stops[i])].map(s=>s.join(',')).join(' '))
    const actor=field?.querySelector<HTMLElement>('.route-actor')
    if(actor){actor.style.left=last[0]+'%';actor.style.top=last[1]+'%'}
    field?.querySelector('.route-hand')?.remove()
    const beads=t.root.querySelector('.town-beads')
    if(beads)beads.innerHTML=[0,1,2].map(i=>'<i class="'+(i<visited.length?'filled':'')+'"></i>').join('')
    t.foley('sparkle')
    if(visited.length===3)t.finish(game.result,scene(),'playDone')
  }
  function bindTrace(){
    const field=t.stage.querySelector<HTMLElement>('.route-field')
    if(!field)return
    const route=[[10,74] as [number,number],...stops] as [number,number][]
    const lengths=[0]
    for(let i=1;i<route.length;i++)lengths.push(lengths[i-1]!+Math.hypot(route[i]![0]-route[i-1]![0],route[i]![1]-route[i-1]![1]))
    const total=lengths.at(-1)||1
    const actor=field.querySelector<HTMLElement>('.route-actor')
    bindPathTrace({surface:field,path:route,signal:t.stepSignal(),
      onProgress:(_progress,point)=>{if(actor){actor.style.left=point[0]+'%';actor.style.top=point[1]+'%'}},
      onReach:index=>reach(index),
      onTap:point=>{
        let best=0,distance=Infinity
        stops.forEach((stop,i)=>{const d=Math.hypot(stop[0]-point[0],stop[1]-point[1]);if(d<distance){distance=d;best=i}})
        visit(best)
      },
      stops:stops.map((_,i)=>lengths[i+1]!/total)})
  }
  function show(){
    t.view(game.label,scene(),'',visited.length,String([0,1,2].find(i=>!visited.includes(i))))
    bindTrace()
  }
  show();t.voice('followTrail')
  t.listen(id=>{
    if(!/^[012]$/.test(id)||visited.includes(Number(id)))return
    visit(Number(id))
  })
}
export function playScene(t:TownTable,key:Key){
  switch(pictureGames[key].kind){
    case 'find':return findInScene(t,key)
    case 'make':return makeArt(t,key)
    case 'steps':return changeScene(t,key as keyof typeof sequences)
    case 'trail':return followScene(t,key)
    default:throw Error('音乐游戏需要播放节奏')
  }
}
