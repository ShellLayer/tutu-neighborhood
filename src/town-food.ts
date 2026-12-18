import { tutuPortrait } from './art'
import { packBox, parkPicnic } from './park-picnic'
import { itemArt, tileArt } from './picnic-art'
import { breadNames, dishNames, type Bread, type Dish, type Kitchen, type Memories } from './state'
import { card, object, touch, type TownTable } from './town-table'
import type { foodGames, Tile } from './town-games'
import { bindDragToTargets } from './gesture'
import { cutout } from './tour-art'
import { bindScrubSurface, bindSwirlBowl } from './tactile'

type Noodle='tomato'|'greens'|'plain'
const vegetables:Record<Noodle,Tile>={tomato:['🍅','番茄'],greens:['🥬','青菜'],plain:['🍜','面条']}
const loaves:Record<Bread,Tile>={roll:['🥯',breadNames.roll],braid:['🥖',breadNames.braid],toast:['🍞',breadNames.toast]}
const recipes=Object.keys(vegetables) as Noodle[], varieties=Object.keys(loaves) as Bread[]

// Early saves counted buns without recording their shape. They appear as plain rolls.
function breadCount(life:Memories,kind:Bread){
  return life.breads.filter(v=>v===kind).length+(kind==='roll'?Math.max(0,life.bag.bun-life.breads.length):0)
}
export function takeBread(life:Memories,kind:Bread){
  if(life.bag.bun<=0||breadCount(life,kind)<=0)return false
  const at=life.breads.indexOf(kind)
  if(at>=0)life.breads.splice(at,1)
  life.bag.bun--
  return true
}
function cook(t:TownTable,house:Kitchen){
  const who=house==='home'?'妈妈':'奶奶'
  let dish:Noodle|undefined,washed=false,inPot=false
  const stock=t.life.kitchens[house]
  function worktop(stage:'wash'|'pot'|'stir'|'done'){
    const next=stage==='wash'?'prep':stage==='done'?'cooked':stage
    const tool=stage==='wash'?(dish==='plain'?'🥣':'🧼'):stage==='pot'?'':'🥄'
    const surface=stage==='wash'?'🚰':stage==='done'?'🍜':'🍲'
    return '<div class="cook-surface cook-'+stage+'"><button type="button" class="cook-vessel" data-town="'+next+'" aria-label="'+
      (stage==='wash'?'准备食材':stage==='pot'?'放进锅里':stage==='stir'?'搅一搅':'面做好啦')+'"'+(stage==='done'?' disabled':'')+'><b>'+tileArt(surface)+'</b>'+
      (stage==='done'&&dish==='plain'?'':'<i>'+tileArt(vegetables[dish!][0])+'</i>')+
      (stage==='done'?'':'<span>'+tileArt(tool)+'</span>')+'</button></div>'
  }
  function gesture(stage:'wash'|'pot'|'stir'){
    const vessel=t.stage.querySelector<HTMLElement>('[data-town="'+(stage==='wash'?'prep':stage)+'"]')
    if(!vessel)return
    const signal=t.stepSignal()
    if(stage==='wash'){
      bindScrubSurface({surface:vessel.parentElement??vessel,targetSelector:'[data-town="prep"]',
        toolHtml:tileArt('🧼'),burstKind:'bubble',foleyKind:'splash',signal,foley:t.foley,
        onHit:()=>{if(!washed){washed=true;t.view('给'+who+'的锅里放好食材',worktop('pot'),'');t.voice('cookAdult');gesture('pot')}}})
    }else if(stage==='pot'){
      const ingredient=document.createElement('button')
      ingredient.type='button';ingredient.className='cook-ingredient';ingredient.dataset.town='veg'
      ingredient.setAttribute('aria-label','把菜放进锅里')
      ingredient.innerHTML=tileArt(vegetables[dish!][0])
      vessel.parentElement?.append(ingredient)
      bindDragToTargets({root:t.root,sourcesSelector:'.cook-ingredient',targetsSelector:'.cook-pot [data-town="pot"]',
        signal,foley:t.foley,onDrop:()=>putInPot()})
    }else if(stage==='stir'){
      const spoon=vessel.querySelector<HTMLElement>('span')
      if(spoon)bindSwirlBowl({bowl:vessel,spoon,signal,foley:t.foley,onStep:()=>{inPot=true;finishCook()}})
    }
  }
  function putInPot(){
    if(inPot)return
    inPot=true;t.view('和'+who+'一起搅一搅',worktop('stir'),'');t.voice('stirTogether');gesture('stir')
  }
  function finishCook(){
    const selected=dish!
    t.finish(who+'做好了'+dishNames[selected],worktop('done'),'dishReady',()=>{
      if(stock[selected]>=99||(selected!=='plain'&&t.life.bag[selected]<=0))return false
      if(selected!=='plain')t.life.bag[selected]--
      stock[selected]++
      return true
    },'dining')
  }
  t.view('挑一样食材',object('🧺'),recipes.map(id=>card(id,vegetables[id],stock[id]>=99||(id!=='plain'&&!t.life.bag[id]),id==='plain'?undefined:t.life.bag[id])).join('')+
    (!t.life.bag.greens&&!t.life.bag.tomato?card('market',['🛒','去买菜']):''))
  t.voice('cookPick')
  t.listen(id=>{
    if(id==='market'){t.travel('market',0);return}
    if(!dish){
      if(!recipes.includes(id as Noodle))return
      dish=id as Noodle
      const plain=dish==='plain'
      t.view(plain?'备好面条':'用小刷子把菜洗一洗',worktop('wash'),'')
      t.voice(plain?'takeSteps':'washCook')
      gesture('wash');return
    }
    if(id==='prep'&&!washed){
      washed=true;t.view('给'+who+'的锅里放好食材',worktop('pot'),'');t.voice('cookAdult');gesture('pot');return
    }
    if(id==='pot'&&washed&&!inPot){putInPot();return}
    if(id==='stir'&&inPot)finishCook()
  })
}
function serve(t:TownTable,house:Kitchen){
  const stock=t.life.kitchens[house],ready=(Object.keys(dishNames) as Dish[]).filter(id=>stock[id]>0)
  const icon=(id:Dish)=>id==='friedRice'?'🍚':id==='tomatoEgg'?'🍳':vegetables[id][0]
  if(!ready.length){
    t.view('先去厨房做一碗面',object('🍽️'),card('kitchen',['🍳','去厨房']))
    t.voice('guideKitchenEmpty');t.listen(()=>t.travel(house,house==='home'?3:0));return
  }
  let dish:Dish|undefined
  const seated=new Set<string>()
  const guests:Tile[]=house==='home'?[['👧🏻','兔兔'],['👩🏻','妈妈'],['👨🏻','爸爸']]:[['👧🏻','兔兔'],['👵🏻','奶奶'],['👴🏻','爷爷']]
  t.view('开饭啦，选一锅',object('🍲'),ready.map(id=>card(id,[icon(id),dishNames[id]],false,stock[id])).join(''))
  t.voice('serveDish')
  const serving=()=>dish==='friedRice'||dish==='tomatoEgg'?icon(dish):'🍜'
  function seats(){
    const family=guests.map(([face,name],i)=>'<button type="button" class="family-seat" data-town="seat'+i+'" data-drop="seat'+i+'" aria-label="给'+name+'盛饭"'+(seated.has('seat'+i)?' disabled':'')+'><b>'+(i===0?tutuPortrait():tileArt(face))+'</b><i>'+(seated.has('seat'+i)?tileArt(serving()):itemArt('plate'))+'</i></button>').join('')
    const ladle=touch('serve','盛一碗',cutout('cooking'),'serve-ladle')
    t.view('把面条盛到每个人的盘子里','<div class="family-supper">'+family+'</div>',ladle,seated.size)
    bindDragToTargets({root:t.root,sourcesSelector:'.serve-ladle',targetsSelector:'.family-seat',
      signal:t.stepSignal(),foley:t.foley,onDrop:(_id,hot)=>sit(hot)})
  }
  function sit(id:string){
    if(!dish||!['seat0','seat1','seat2'].includes(id)||seated.has(id))return
    seated.add(id)
    if(seated.size<3){seats();return}
    const selected=dish
    t.finish('一家人分享了'+dishNames[selected],object(serving(),'一家人开饭啦'),'picnicDone',()=>{
      if(stock[selected]<=0)return false
      stock[selected]--
      if(house==='grand')t.life.meal=dishNames[selected]
      return true
    })
  }
  t.listen(id=>{
    if(!dish){if(ready.includes(id as Dish)){dish=id as Dish;seats();t.voice('guideSeats')}return}
    sit(id)
  })
}
function breadGame(t:TownTable,key:'breakfast'|'shareBread'|'packLunch'){
  if(!t.life.bag.bun){
    t.view('去商场挑个面包吧',object('🛍️'),card('bakery',['🥐','去买面包']))
    t.voice('needLunch');t.listen(()=>t.travel('mall',1));return
  }
  if(key==='packLunch'&&t.life.bag.lunchbox>=99){
    t.view('便当盒装满啦',object('🍱'),card('picnic',['🪁','去公园野餐']))
    t.voice('lunchPacked');t.listen(()=>t.travel('plaza',0));return
  }
  let bread:Bread|undefined
  const options:Tile[]=key==='breakfast'?[['🥛','配牛奶'],['🍓','抹果酱']]:
    key==='shareBread'?[['👵🏻','分给奶奶'],['👴🏻','分给爷爷']]:[['💧','带上水壶'],['🥛','带上牛奶']]
  t.view('挑一个面包',object('🛍️'),varieties.filter(id=>breadCount(t.life,id)>0).map(id=>card(id,loaves[id],false,breadCount(t.life,id))).join(''))
  t.voice('breadUse')
  t.listen(id=>{
    if(!bread){
      if(!varieties.includes(id as Bread)||!breadCount(t.life,id as Bread))return
      const choice=id as Bread
      if(key==='packLunch'){packBox(t,choice,()=>takeBread(t.life,choice));return}
      bread=choice
      t.view(key==='shareBread'?'分给谁？把家人拖到面包旁':'早餐怎么吃？把配菜拖到面包上',object(loaves[bread][0]).replace('class="town-object"','class="town-object" data-drop="bread"'),options.map((tile,i)=>card('with'+i,tile)).join(''))
      t.voice(key==='shareBread'?'guideBreadWho':'guideBreadSide')
      bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .town-card',targetsSelector:'[data-drop="bread"]',
        signal:t.stepSignal(),foley:t.foley,onDrop:id=>chooseSide(id)})
      return
    }
    chooseSide(id)
  })
  function chooseSide(id:string){
    if(!bread)return
    const tile=options[id==='with0'?0:id==='with1'?1:-1]
    if(!tile)return
    const selected=bread
    const title=key==='shareBread'?breadNames[selected]+tile[1]:'用'+breadNames[selected]+tile[1]+'做了早餐'
    const guest=key==='shareBread'?tile[0]:'🍽️'
    const plate='<div class="breakfast-plate">'+tileArt(loaves[selected][0])+tileArt(tile[0])+'</div>'
    t.view(key==='shareBread'?'递给家人尝一尝':'为面包配好早餐',plate,card('serve',[guest,key==='shareBread'?'分一半':'装盘']))
    t.voice(key==='shareBread'?'guideSeats':'serveDish')
    t.listen(command=>{if(command==='serve')t.finish(title,plate,'picnicDone',()=>takeBread(t.life,selected))})
  }
}
export function kitchenGame(t:TownTable,key:keyof typeof foodGames){
  const house=t.place==='grand'?'grand':'home'
  switch(key){
    case 'cook':return cook(t,house)
    case 'serve':return serve(t,house)
    case 'parkLunch':return parkPicnic(t)
    default:return breadGame(t,key)
  }
}
