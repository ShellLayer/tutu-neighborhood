import { classBlocks } from './friends'
import { icon } from './art'
import { playOuting } from './school-clinic'
import { playDay } from './everyday'
import { tileArt } from './picnic-art'
import { playTour, colors } from './tour'
import { playScene } from './town-scenes'
import { handGames, isHandsOn, handsOn, type HandKey } from './hands-on'
import { tapNote } from './music'
import { note, type Place, type Item } from './state'
import { type StudioActions } from './studio-controls'
import { isOutingGame, isDailyGame, isTourGame, pictureGames, foodGames, townGames, type TownKey, type PictureGame } from './town-games'
import { kitchenGame } from './town-food'
import { card, object, type TownTable } from './town-table'
import { playFoley, type FoleyKind } from './foley'
import { spawnBurst, type BurstKind } from './tactile'
import { toySceneURL, toyTheme } from './toy-scene'
import { bounce, celebrate, haptic, popIn, shake } from './motion'

type Actions=StudioActions & {travel:TownTable['travel']}
export function openTownPlay(dialog:HTMLDialogElement,key:TownKey|HandKey,place:Place,part:number,actions:Actions,item?:Item) {
  const repeatable=Object.hasOwn(pictureGames,key)||isDailyGame(key)||isTourGame(key)&&!item
  const entry=isHandsOn(key)?handGames[key]:townGames[key],life=actions.life,controller=new AbortController()
  dialog.classList.add('town-dialog');dialog.setAttribute('aria-label',entry.label)
  dialog.innerHTML='<section class="town-work" data-town-game="'+key+'"><header><h2>'+tileArt(entry.icon)+' '+entry.label+'</h2><div class="town-tools"><button type="button" data-action="guide-hear" aria-label="听玩法">'+tileArt('👂')+'</button><button type="button" data-action="close" aria-label="收起来">'+icon('close',24)+'</button></div></header>'+
    '<div class="town-board"><p class="town-hint" role="status"></p><div class="town-stage"></div></div><footer class="town-tray"></footer></section>'
  if(!dialog.open)dialog.showModal()
  const board=dialog.querySelector<HTMLElement>('.town-board')!,stage=dialog.querySelector<HTMLElement>('.town-stage')!
  const tray=dialog.querySelector<HTMLElement>('.town-tray')!,hint=dialog.querySelector<HTMLElement>('.town-hint')!
  const root=dialog.querySelector<HTMLElement>('.town-work')!
  board.style.backgroundImage='url("'+toySceneURL(toyTheme(place,part,key))+'")'
  board.dataset.theme=toyTheme(place,part,key)
  let handle:(id:string)=>void=()=>{},committed=false,writing=false,stepController=new AbortController()
  const resetStep=()=>{stepController.abort();stepController=new AbortController()}
  controller.signal.addEventListener('abort',()=>stepController.abort(),{once:true})
  const foley=(kind:FoleyKind)=>playFoley(kind,actions.sound())
  const burst=(clientX:number,clientY:number,kind:BurstKind='sparkle')=>spawnBurst(board,clientX,clientY,kind)
  const view:TownTable['view']=(words,center,choices,progress,suggest)=>{
    const previous=document.activeElement instanceof HTMLButtonElement&&root.contains(document.activeElement)?document.activeElement.dataset.town:undefined
    resetStep()
    hint.textContent=words;stage.innerHTML=center;tray.innerHTML=choices
    if(suggest)dialog.querySelector('[data-town="'+suggest+'"]')?.setAttribute('data-suggest','')
    if(progress!==undefined)hint.insertAdjacentHTML('beforeend','<span class="town-beads" role="img" aria-label="已完成'+progress+'步">'+[0,1,2].map(i=>'<i class="'+(i<progress?'filled':'')+'"></i>').join('')+'</span>')
    const next=suggest?dialog.querySelector<HTMLButtonElement>('[data-town="'+suggest+'"]:not(:disabled)'):undefined
    const same=previous?dialog.querySelector<HTMLButtonElement>('[data-town="'+previous+'"]:not(:disabled)'):undefined
    const fallback=dialog.querySelector<HTMLButtonElement>('.town-tray button:not(:disabled),.town-stage button:not(:disabled)')
    ;(next??same??fallback)?.focus({preventScroll:true})
    popIn(stage,.985)
    for(const card of tray.querySelectorAll('.town-card,.touch-piece'))bounce(card,4)
  }
  const finish:TownTable['finish']=(title,center,cue,apply,next)=>{
    if(committed||writing)return
    if(apply&&!apply()){actions.voice('inventoryFull');view('书包或餐桌没有空位啦',object('🧺'),card('leave',['↩','收起来']));handle=()=>actions.done('inventoryFull','bag');return}
    committed=true
    if(!isHandsOn(key))note(life,place,title,key)
    async function write(){
      if(writing)return
      writing=true;tray.inert=true;stage.inert=true
      const saved=await actions.save()
      if(controller.signal.aborted)return
      writing=false;tray.inert=false;stage.inert=false
    if(!saved){view('请再保存一次',center,card('retry',['📒','再保存一次']));handle=()=>void write();return}
      const destination=next==='dining'?['🍽️','去餐厅'] as const:next==='picnic'?['🪁','去公园野餐'] as const:next?.tile
      const onward=destination?card('next',destination):''
      const replay=repeatable?card('again',['↶','再玩一次']):''
      view(title,center,onward+replay+card('done',['✓','好了']))
      const box=board.getBoundingClientRect()
      burst(box.left+box.width/2,box.top+box.height*.42,'sparkle')
      celebrate(stage)
      foley('sparkle')
      actions.voice(cue)
      handle=id=>{
        if(id==='next'&&next==='dining')actions.travel(place,place==='home'?4:1)
        else if(id==='next'&&next==='picnic')actions.travel('plaza',0)
        else if(id==='next'&&typeof next==='object')actions.travel(next.place,next.part,next.play)
        else if(id==='again'&&repeatable){committed=false;begin()}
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
    view,listen:fn=>{handle=fn},finish,travel:actions.travel,
    backdrop:src=>{board.style.backgroundImage='url("'+src+'"),url("'+toySceneURL(toyTheme(place,part,key))+'")'},
    root,stage,stepSignal:()=>stepController.signal,foley,burst}
  function begin(){
    if(isOutingGame(key)){playOuting(table,key);return}
    if(key==='togetherBlocks'){classBlocks(table);return}
    if(isDailyGame(key)){playDay(table,key);return}
    if(key==='mixPaint'){colors(table);return}
    if(isTourGame(key)){playTour(table,key,item);return}
    if(isHandsOn(key)){handsOn(table,key);return}
    if(Object.hasOwn(foodGames,key)){kitchenGame(table,key as keyof typeof foodGames);return}
    const gameKey=key as keyof typeof pictureGames,game=pictureGames[gameKey]
    if(game.kind==='echo')echoGame(table,game,gameKey)
    else playScene(table,gameKey)
  }
  begin()
  return ()=>{controller.abort();dialog.classList.remove('town-dialog');dialog.removeAttribute('aria-label')}
}

function shuffled(){
  const values=[0,1,2]
  for(let i=2;i>0;i--){const j=Math.floor(Math.random()*(i+1));[values[i],values[j]]=[values[j],values[i]]}
  return values
}
function echoGame(t:TownTable,game:PictureGame,key:string){
  const melody=shuffled(),tones=key==='orchestra'?['piano','drum','violin']:
    ['doveSong','forestSong','birdSong'].includes(key)?['chirp','coo','trill']:['drum','bell','xylophone']
  let round=1, position=0, demonstrating=false, timer=0
  t.signal.addEventListener('abort',()=>window.clearTimeout(timer),{once:true})
  function ring(i:number){if(t.sound())tapNote(tones[i])}
  function board(message:string,sounding=-1){
    const tile=game.pieces[sounding]
    const figures=game.pieces.map(([symbol,name,art],i)=>'<button type="button" class="echo-source'+(i===sounding?' ringing':'')+'" data-town="'+i+'" aria-label="'+name+'"'+(demonstrating?' disabled':'')+'><i>'+tileArt(symbol,art)+'</i><span aria-hidden="true"></span>'+(i===sounding?'<b class="echo-note" aria-hidden="true">'+tileArt('🎵')+'</b>':'')+'</button>').join('')
    const prompt='<div class="echo-garden echo-'+key+'">'+figures+'</div>'+(tile?'<div class="'+(demonstrating?'town-object ':'')+'echo-caption"><strong>'+tile[1]+'</strong></div>':'')
    t.view(message,prompt,card('listen',['🔊','再听一遍'],demonstrating),round-1,demonstrating?undefined:'listen')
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
    if(i!==melody[position]){shake(t.stage.querySelector('.echo-garden')??t.stage);demonstrate();return}
    ring(i);haptic();position++
    if(position<round){board('接着点',i);return}
    if(round===3){t.finish(game.result,object(game.icon,'<span class="note-badge">'+tileArt('♫')+'</span>'),'playDone');return}
    round++;demonstrate()
  })
  t.voice('echoTune');demonstrate()
}


