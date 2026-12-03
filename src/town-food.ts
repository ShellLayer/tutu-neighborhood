import { breadNames, dishNames, type Bread, type Dish, type Kitchen, type Memories } from './state'
import { card, object, type TownTable } from './town-table'
import type { foodGames, Tile } from './town-games'

const vegetables:Record<Dish,Tile>={tomato:['🍅','番茄'],greens:['🥬','青菜'],plain:['🍜','面条']}
const loaves:Record<Bread,Tile>={roll:['🥯',breadNames.roll],braid:['🥖',breadNames.braid],toast:['🍞',breadNames.toast]}
const recipes=Object.keys(dishNames) as Dish[], varieties=Object.keys(loaves) as Bread[]

// Early saves counted buns without recording their shape. They appear as plain rolls.
function breadCount(life:Memories,kind:Bread){
  return life.breads.filter(v=>v===kind).length+(kind==='roll'?Math.max(0,life.bag.bun-life.breads.length):0)
}
function takeBread(life:Memories,kind:Bread){
  if(life.bag.bun<=0||breadCount(life,kind)<=0)return false
  const at=life.breads.indexOf(kind)
  if(at>=0)life.breads.splice(at,1)
  life.bag.bun--
  return true
}
function cook(t:TownTable,house:Kitchen){
  const who=house==='home'?'妈妈':'奶奶', person=house==='home'?'👩🏻‍🍳':'👵🏻'
  let dish:Dish|undefined,washed=false
  const stock=t.life.kitchens[house]
  t.view('挑一样食材',object('🧺'),recipes.map(id=>card(id,vegetables[id],stock[id]>=99||(id!=='plain'&&!t.life.bag[id]),id==='plain'?undefined:t.life.bag[id])).join('')+
    (!t.life.bag.greens&&!t.life.bag.tomato?card('market',['🛒','去买菜']):''))
  t.voice('cookPick')
  t.listen(id=>{
    if(id==='market'){t.travel('market',0);return}
    if(!dish){
      if(!recipes.includes(id as Dish))return
      dish=id as Dish
      const plain=dish==='plain'
      t.view(plain?'备好面条':'把菜洗一洗',object(vegetables[dish][0]),card('prep',plain?['🥣','备面']:['🚿','洗菜']))
      t.voice(plain?'takeSteps':'washCook');return
    }
    if(id==='prep'&&!washed){
      washed=true;t.view('请'+who+'掌勺',object(person,'🍲'),card('pot',['🍳','递给'+who]));t.voice('cookAdult');return
    }
    if(id!=='pot'||!washed)return
    const selected=dish
    t.finish(who+'做好了'+dishNames[selected],object('🍜',dishNames[selected]),'dishReady',()=>{
      if(stock[selected]>=99||(selected!=='plain'&&t.life.bag[selected]<=0))return false
      if(selected!=='plain')t.life.bag[selected]--
      stock[selected]++
      return true
    },'dining')
  })
}
function serve(t:TownTable,house:Kitchen){
  const stock=t.life.kitchens[house],ready=recipes.filter(id=>stock[id]>0)
  if(!ready.length){
    t.view('先去厨房做一碗面',object('🍽️'),card('kitchen',['🍳','去厨房']))
    t.voice('guideKitchenEmpty');t.listen(()=>t.travel(house,house==='home'?3:0));return
  }
  let dish:Dish|undefined
  const seated=new Set<string>()
  const guests:Tile[]=house==='home'?[['👧🏻','兔兔'],['👩🏻','妈妈'],['👨🏻','爸爸']]:[['👧🏻','兔兔'],['👵🏻','奶奶'],['👴🏻','爷爷']]
  t.view('开饭啦，选一锅',object('🍲'),ready.map(id=>card(id,[vegetables[id][0],dishNames[id]],false,stock[id])).join(''))
  t.voice('serveDish')
  function seats(){
    t.view('给每个人盛一碗',object('🍲',dishNames[dish!]),guests.map(([face,name],i)=>card('seat'+i,[seated.has('seat'+i)?'🍜':face,name],seated.has('seat'+i))).join(''),seated.size)
  }
  t.listen(id=>{
    if(!dish){if(ready.includes(id as Dish)){dish=id as Dish;seats();t.voice('guideSeats')}return}
    if(!['seat0','seat1','seat2'].includes(id)||seated.has(id))return
    seated.add(id)
    if(seated.size<3){seats();return}
    const selected=dish
    t.finish('一家人分享了'+dishNames[selected],object('🍜','一家人开饭啦'),'picnicDone',()=>{
      if(stock[selected]<=0)return false
      stock[selected]--
      if(house==='grand')t.life.meal=dishNames[selected]
      return true
    })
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
      bread=id as Bread
      t.view(key==='packLunch'?'便当里再放什么？':key==='shareBread'?'分给谁？':'早餐怎么吃？',object(loaves[bread][0]),options.map((tile,i)=>card('with'+i,tile)).join(''))
      t.voice(key==='packLunch'?'guideBreadDrink':key==='shareBread'?'guideBreadWho':'guideBreadSide');return
    }
    const tile=options[id==='with0'?0:id==='with1'?1:-1]
    if(!tile)return
    const selected=bread
    const title=key==='packLunch'?'把'+breadNames[selected]+'装进了野餐盒':key==='shareBread'?breadNames[selected]+tile[1]:'用'+breadNames[selected]+tile[1]+'做了早餐'
    t.finish(title,object(key==='packLunch'?'🍱':loaves[selected][0],tile[0]),key==='packLunch'?'lunchPacked':'picnicDone',()=>{
      if(key==='packLunch'&&t.life.bag.lunchbox>=99)return false
      if(!takeBread(t.life,selected))return false
      if(key==='packLunch'){
        t.life.bag.lunchbox++
        t.life.lunches.push({bread:selected,drink:id==='with0'?'water':'milk'})
      }
      return true
    },key==='packLunch'?'picnic':undefined)
  })
}
function picnic(t:TownTable){
  if(!t.life.bag.lunchbox){
    t.view('回家装一盒野餐便当吧',object('🧺'),card('home',['🏠','回家装便当']))
    t.voice('guidePicnicHome');t.listen(()=>t.travel('home',3));return
  }
  const packed=t.life.lunches[0]??{bread:'roll',drink:'water'}
  const bread=loaves[packed.bread],drink=packed.drink==='water'?'💧':'🥛'
  let open=false
  t.view('铺好野餐垫',object('🧺'),card('mat',['🟩','铺垫子']))
  t.voice('guidePicnicMat')
  t.listen(id=>{
    if(!open&&id==='mat'){open=true;t.view('打开便当盒',object('🟩'),card('box',['🍱','打开便当']));t.voice('guidePicnicBox');return}
    if(!open||id!=='box')return
    t.finish('在公园吃了从家带来的'+bread[1]+'便当',object(bread[0],drink),'picnicDone',()=>{
      if(!t.life.bag.lunchbox)return false
      t.life.bag.lunchbox--;t.life.lunches.shift();return true
    })
  })
}
export function kitchenGame(t:TownTable,key:keyof typeof foodGames){
  const house=t.place==='grand'?'grand':'home'
  switch(key){
    case 'cook':return cook(t,house)
    case 'serve':return serve(t,house)
    case 'parkLunch':return picnic(t)
    default:return breadGame(t,key)
  }
}
