import { roomImage } from './indoors'
import { tapNote } from './music'
import { note, type Place } from './state'
import { type StudioActions } from './studio-controls'
import { pictureGames, foodGames, townGames, type TownKey, type Craft, type PictureGame } from './town-games'
import { kitchenGame } from './town-food'
import { card, object, craftPicture, type TownTable } from './town-table'

type Actions=StudioActions & {travel:(place:Place,part:number)=>void}
export function openTownPlay(dialog:HTMLDialogElement,key:TownKey,place:Place,part:number,actions:Actions) {
  const entry=townGames[key],life=actions.life,controller=new AbortController()
  dialog.classList.add('town-dialog');dialog.setAttribute('aria-label',entry.label)
  dialog.innerHTML='<section class="town-work" data-town-game="'+key+'"><header><h2>'+entry.icon+' '+entry.label+'</h2><div class="town-tools"><button type="button" data-action="guide-hear" aria-label="听玩法">👂</button><button type="button" data-action="close" aria-label="收起来">×</button></div></header>'+
    '<div class="town-board"><p class="town-hint" role="status"></p><div class="town-stage"></div></div><footer class="town-tray"></footer></section>'
  if(!dialog.open)dialog.showModal()
  const board=dialog.querySelector<HTMLElement>('.town-board')!,stage=dialog.querySelector<HTMLElement>('.town-stage')!
  const tray=dialog.querySelector<HTMLElement>('.town-tray')!,hint=dialog.querySelector<HTMLElement>('.town-hint')!
  board.style.backgroundImage='linear-gradient(#fff8e87a,#fffae758),url("'+roomImage(place,part)+'")'
  let handle:(id:string)=>void=()=>{},committed=false,writing=false
  const view:TownTable['view']=(words,center,choices,progress,suggest)=>{
    hint.textContent=words;stage.innerHTML=center;tray.innerHTML=choices
    if(suggest)dialog.querySelector('[data-town="'+suggest+'"]')?.setAttribute('data-suggest','')
    if(progress!==undefined)hint.insertAdjacentHTML('beforeend','<span class="town-beads" aria-label="已完成'+progress+'步">'+[0,1,2].map(i=>'<i class="'+(i<progress?'filled':'')+'"></i>').join('')+'</span>')
  }
  const finish:TownTable['finish']=(title,center,cue,apply,next)=>{
    if(committed||writing)return
    if(apply&&!apply()){actions.voice('inventoryFull');view('书包或餐桌没有空位啦',object('🧺'),card('leave',['↩','收起来']));handle=()=>actions.done('inventoryFull','bag');return}
    committed=true;note(life,place,title,key)
    async function write(){
      if(writing)return
      writing=true;tray.inert=true;stage.inert=true
      const saved=await actions.save()
      if(controller.signal.aborted)return
      writing=false;tray.inert=false;stage.inert=false
      if(!saved){view('请再保存一次',center,card('retry',['💾','再保存一次']));handle=()=>void write();return}
      view(title,center,(next==='dining'?card('next',['🍽️','去餐厅']):next==='picnic'?card('next',['🪁','去公园野餐']):'')+card('done',['✓','好了']))
      actions.voice(cue)
      handle=id=>{
        if(id==='next'&&next==='dining')actions.travel(place,place==='home'?4:1)
        else if(id==='next'&&next==='picnic')actions.travel('plaza',0)
        else if(id==='done')actions.done(cue,key)
      }
    }
    void write()
  }
  dialog.addEventListener('click',event=>{
    const target=(event.target as Element).closest<HTMLButtonElement>('button[data-town]')
    if(target&&!target.disabled&&!writing)handle(target.dataset.town!)
  },{signal:controller.signal})
  const table:TownTable={life,place,signal:controller.signal,sound:actions.sound,voice:actions.voice,
    view,listen:fn=>{handle=fn},finish,travel:actions.travel}
  if(Object.hasOwn(foodGames,key))kitchenGame(table,key as keyof typeof foodGames)
  else pictureGame(table,key as keyof typeof pictureGames)
  return ()=>{controller.abort();dialog.classList.remove('town-dialog');dialog.removeAttribute('aria-label')}
}

function shuffled(){
  const values=[0,1,2]
  for(let i=2;i>0;i--){const j=Math.floor(Math.random()*(i+1));[values[i],values[j]]=[values[j],values[i]]}
  return values
}
function echoGame(t:TownTable,game:PictureGame){
  const melody=shuffled(),tones=['drum','bell','xylophone']
  let round=1, position=0, demonstrating=false, timer=0
  t.signal.addEventListener('abort',()=>window.clearTimeout(timer),{once:true})
  function ring(i:number){if(t.sound())tapNote(tones[i])}
  function board(message:string,sounding=-1){
    const tile=game.pieces[sounding]
    const prompt=tile?object(tile[0],tile[1]):object(game.icon)
    t.view(message,prompt,game.pieces.map((piece,i)=>card(String(i),piece,demonstrating)).join('')+
      card('listen',['🔊','再听一遍'],demonstrating),round-1,demonstrating?undefined:'listen')
  }
  function demonstrate(){
    position=0;demonstrating=true
    function show(index:number){
      if(index===round){demonstrating=false;board('轮到兔兔啦');return}
      const note=melody[index]
      ring(note);board('看一看，听一听',note)
      timer=window.setTimeout(()=>{board('看一看，听一听');timer=window.setTimeout(()=>show(index+1),180)},620)
    }
    show(0)
  }
  t.listen(id=>{
    if(demonstrating)return
    if(id==='listen'){demonstrate();return}
    const i=Number(id)
    if(!Number.isInteger(i)||!game.pieces[i])return
    if(i!==melody[position]){demonstrate();return}
    ring(i);position++
    if(position<round){board('接着点');return}
    if(round===3){t.finish(game.result,object(game.icon,'♫'),'playDone');return}
    round++;demonstrate()
  })
  t.voice('echoTune');demonstrate()
}
function pictureGame(t:TownTable,key:keyof typeof pictureGames){
  const game=pictureGames[key],{kind,pieces}=game,chosen:number[]=[]
  if(kind==='echo'){echoGame(t,game);return}
  const goal=kind==='find'?shuffled():[0,1,2]
  let order=shuffled()
  const guides={find:'pickPicture',make:'makePicture',steps:'takeSteps',trail:'followTrail'} as const
  const words={find:'找一样的图',make:'点图案放进去',steps:'接下来用什么？',trail:'点亮起来的地方'}
  const instruction=words[kind]
  function render(again=false){
    const step=chosen.length,target=goal[step]
    let center='',choices=''
    if(kind==='trail'){
      center='<div class="town-path"><span class="path-player step-'+step+'">'+game.icon+'</span>'+pieces.map((p,i)=>
        '<button type="button" data-town="'+i+'" class="path-stop stop-'+i+(i===target?' lit':'')+'" aria-label="'+p[1]+'"'+(i!==target?' disabled':'')+'>'+p[0]+'</button>').join('')+'</div>'
    }else{
      center=kind==='make'?craftPicture(key,chosen):object(pieces[target][0],kind==='find'?'':pieces[target][1])
      choices=(kind==='steps'||kind==='find'?order:[0,1,2]).map(i=>card(String(i),pieces[i])).join('')
    }
    t.view(again?'再看一眼':instruction,center,choices,step,kind==='make'?undefined:String(target))
  }
  render();t.voice(guides[kind])
  t.listen(id=>{
    const i=Number(id)
    if(!Number.isInteger(i)||!pieces[i])return
    if(kind!=='make'&&i!==goal[chosen.length]){render(true);return}
    chosen.push(i);order=shuffled()
    if(chosen.length<3){render();return}
    const composed=kind==='make'
    const center=composed?craftPicture(key,chosen):object(key==='growGreens'?'🥬':game.icon,'✓')
    t.finish(game.result,center,'playDone',()=>{
      if(key==='growGreens'){if(t.life.bag.greens>=99)return false;t.life.bag.greens++}
      if(composed){
        const design:Craft={id:Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-'),game:key,picks:[...chosen]}
        t.life.crafts.push(design)
      }
      return true
    })
  })
}
