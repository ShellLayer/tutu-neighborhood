import { tileArt, homeArt, materialArt, toyArt } from './picnic-art'
import { card, shuffle, craftPicture, craftSlots, craftMaterial, saveCreation, type TownTable } from './town-table'
import { pictureGames } from './town-games'

type Key=keyof typeof pictureGames
export function makeArt(t:TownTable,key:Key){
  const game=pictureGames[key],pieces=new Map<number,number>()
  const history:Map<number,number>[]=[]
  let tool=0
  const art=()=>craftPicture(key,[...pieces.values()],[...pieces.keys()])
  function render(){
    const targets=craftSlots.map(([x,y],i)=>'<button type="button" data-town="slot'+i+'" aria-label="放在位置'+(i+1)+'" class="art-slot" style="left:'+x+'%;top:'+y+'%">'+(pieces.has(i)?'':'＋')+'</button>').join('')
    const tools=game.pieces.map((v,i)=>'<button type="button" class="town-card'+(i===tool?' in-hand':'')+'" aria-pressed="'+(i===tool)+'" data-town="'+i+'" aria-label="'+v[1]+'"><i>'+craftMaterial(key,i)+'</i><b>'+v[1]+'</b></button>').join('')
    t.view('选材料，点画面放下','<div class="craft-desk">'+art()+targets+'</div>',tools+card('undo',['↶','退一步'],!history.length)+card('keep',['📒','收进作品盒'],!pieces.size),undefined,pieces.size>=3?'keep':'slot'+(craftSlots.findIndex((_,i)=>!pieces.has(i))))
  }
  render();t.voice(key==='braveSticker'?'try-braveSticker':'putHere')
  t.listen(id=>{
    if(/^[012]$/.test(id)){tool=Number(id);render();return}
    if(id==='undo'&&history.length){
      const previous=history.pop()!;pieces.clear();previous.forEach((v,k)=>pieces.set(k,v));render();return
    }
    if(/^slot[0-5]$/.test(id)){
      const index=Number(id.slice(4));if(pieces.get(index)===tool)return
      history.push(new Map(pieces));pieces.set(index,tool);render();return
    }
    if(id==='keep'&&pieces.size){
      t.finish(game.result,art(),key==='braveSticker'?'starAward':'playDone',()=>saveCreation(t,key,pieces))
    }
  })
}

export function findInScene(t:TownTable,key:Key){
  const game=pictureGames[key],order=shuffle([0,1,2]),found:number[]=[]
  function picture(symbol:string){
    if(key==='findPillow')return '<span class="pillow-pattern">'+homeArt('pillow')+'<b>'+tileArt(symbol)+'</b></span>'
    if(key==='findKite')return '<span class="kite-pattern">'+tileArt('🪁')+'<b>'+tileArt(symbol)+'</b></span>'
    return tileArt(symbol)
  }
  const positions=shuffle([[18,39],[68,25],[42,66],[80,69],[27,75],[48,31]]).slice(0,3)
  function show(retry=false){
    const goal=order[found.length],tile=game.pieces[goal]
    const objects=game.pieces.map(([symbol,name],i)=>{
      const [x,y]=positions[i]
      return '<button type="button" class="find-object" data-town="'+i+'" aria-label="'+name+'" style="left:'+x+'%;top:'+y+'%"'+(found.includes(i)?' disabled':'')+'>'+picture(symbol)+'</button>'
    }).join('')
    const sample='<div class="find-sample"><b aria-hidden="true">🔎</b>'+picture(tile[0])+'</div>'
    const collection='<div class="found-items">'+found.map(i=>picture(game.pieces[i][0])).join('')+'</div>'
    t.view(retry?'再看看这个样子':'在画里找一找','<div class="find-field">'+sample+objects+collection+'</div>','',found.length,String(goal))
  }
  show();t.voice('lookAround')
  t.listen(id=>{
    if(!/^[012]$/.test(id))return
    const i=Number(id)
    if(i!==order[found.length]){show(true);return}
    found.push(i)
    if(found.length<3){show();return}
    t.finish(game.result,'<div class="specimen-tray">'+found.map(n=>'<i>'+picture(game.pieces[n][0])+'</i>').join('')+'</div>','playDone')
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
export function changeScene(t:TownTable,key:keyof typeof sequences){
  const game=pictureGames[key],[states,effects]=sequences[key]
  let step=0,held=false
  function tool(i:number){
    if(key==='washHands')return homeArt((['soap','tap','towel'] as const)[i])
    if((key==='growGreens'||key==='waterFlowers')&&i===1)return homeArt('can')
    if(key==='layQuilt'&&i!==1)return homeArt(i===0?'pillow':'quilt')
    return tileArt(game.pieces[i][0])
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
      '<span class="changing-object">'+subject+'</span><i class="tool-effect">'+(held?tool(step):tileArt(effect))+'</i></button></div>'
  }
  function show(){
    const choices=game.pieces.map((v,i)=>'<button type="button" class="town-card'+(held&&step===i?' in-hand':'')+'" data-town="'+i+'" aria-label="'+v[1]+'"'+(i<step?' disabled':'')+'><i>'+tool(i)+'</i><b>'+v[1]+'</b></button>').join('')
    t.view(held?game.pieces[step][1]:'拿起需要的东西',drawing(),choices,step,held?'apply':String(step))
  }
  show();t.voice('takeSteps')
  t.listen(id=>{
    if(id===String(step)){held=true;show();return}
    if(id!=='apply'||!held)return
    held=false;step++
    if(step<3){show();return}
    t.finish(game.result,drawing(true),'playDone',()=>{
      if(key==='growGreens'){if(t.life.bag.greens>=99)return false;t.life.bag.greens++}
      return true
    })
  })
}
export function followScene(t:TownTable,key:Key){
  const game=pictureGames[key],stops=key==='flyKite'?[[19,70],[51,41],[79,22]]:key==='bubbles'?[[21,49],[48,24],[78,59]]:[[20,66],[50,29],[81,60]]
  const visited:number[]=[]
  let last=[8,82],before=last
  function scene(){
    const stopArt=(symbol:string)=>key==='gearTrail'?materialArt('gear'):tileArt(symbol)
    const buttons=game.pieces.map(([symbol,name],i)=>'<button type="button" class="route-stop'+(visited.includes(i)?' reached':'')+'" aria-label="'+name+'" data-town="'+i+'" style="left:'+stops[i][0]+'%;top:'+stops[i][1]+'%"'+(visited.includes(i)?' disabled':'')+'>'+stopArt(symbol)+'</button>').join('')
    const trace=[[8,82],...visited.map(i=>stops[i])].map(s=>s.join(',')).join(' ')
    const actor=key==='gearTrail'?'':tileArt(game.icon)
    return '<div class="route-field route-'+key+'"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+trace+'" fill="none" stroke="#ffda82" stroke-width="1.6" stroke-dasharray="2 2"/></svg>'+buttons+
      '<div class="route-actor" style="--from-x:'+before[0]+'%;--from-y:'+before[1]+'%;left:'+last[0]+'%;top:'+last[1]+'%">'+actor+'</div></div>'
  }
  function show(){t.view(game.label,scene(),'',visited.length,String([0,1,2].find(i=>!visited.includes(i))))}
  show();t.voice('followTrail')
  t.listen(id=>{
    if(!/^[012]$/.test(id)||visited.includes(Number(id)))return
    const i=Number(id);visited.push(i);before=last;last=stops[i];show()
    if(visited.length===3)t.finish(game.result,scene(),'playDone')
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
