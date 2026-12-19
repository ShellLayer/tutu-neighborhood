import { avatarIcon } from './art'
import { doActivity, fullBagMessage, shareSnack, type Candy, type IceCream } from './state'
import { itemArt, tileArt, toyArt, type ToyItem } from './picnic-art'
import { card, object, touch, type TownTable } from './town-table'
import { cutout, tourURL } from './tour-art'
import type { Cue } from './voice'
import {earnCoinsButton,refundCoins,spendCoins,walletPrices} from './wallet'
import { bindDragToTargets } from './gesture'

export const handGames={
  fish:{label:'喂小鱼',icon:'🐠'},basket:{label:'整理小菜篮',icon:'🧺'},bear:{label:'陪小熊玩',icon:'🧸'},
  slide:{label:'滑滑梯',icon:'🛝'},skate:{label:'准备去轮滑',icon:'🛼'},
  lollipop:{label:'挑棒棒糖',icon:'🍭'},iceBuy:{label:'买冰淇淋',icon:'🍦'},
  redMeal:{label:'和奶奶吃番茄面',icon:'🍅'},greenMeal:{label:'和奶奶吃青菜面',icon:'🥬'},plainMeal:{label:'和奶奶吃面',icon:'🍜'},
  eatIce:{label:'一起尝冰淇淋',icon:'🍦'},shareFruit:{label:'给爷爷奶奶分水果',icon:'🍊'}
} as const
export type HandKey=keyof typeof handGames
export const isHandsOn=(key:string):key is HandKey=>Object.hasOwn(handGames,key)
function choice(id:string,name:string,picture:string,disabled=false){
  return '<button type="button" class="town-card" data-town="'+id+'" aria-label="'+name+'"'+(disabled?' disabled':'')+'><i>'+picture+'</i><b>'+name+'</b></button>'
}
function complete(t:TownTable,key:HandKey,scene:string,title=handGames[key].label as string){
  t.finish(title,scene,key as Cue,()=>doActivity(t.life,t.place,key)!==fullBagMessage)
}
function sweets(t:TownTable,key:'iceBuy'|'lollipop'){
  const ice=key==='iceBuy'
  const bases:ToyItem[]=ice?['cone','cup']:['pinkPop','orangePop','greenPop']
  const toppings:ToyItem[]=['pinkScoop','chocoScoop','vanillaScoop']
  const ribbons=['🎀','🌼','⭐']
  let base:ToyItem=bases[0],extra=0,step=0
  function scene(){
    return '<div class="sweet-counter"><div class="sweet-order '+(ice?'ice-order':'pop-order')+'" data-drop="order">'+
      '<div class="sweet-base">'+toyArt(base)+'</div>'+(step>=2?'<div class="sweet-top">'+(ice?toyArt(toppings[extra]):ribbons[extra])+'</div>':'')+
      (step===3?'<span class="order-napkin">🎀</span>':'')+'</div></div>'
  }
  function show(){
    const tray=step===0?bases.map((v,i)=>choice('base'+i,(ice?['蛋筒','小杯']:['草莓味','橘子味','苹果味'])[i],toyArt(v))).join(''):
      step===1?(ice?toppings.map((v,i)=>choice('top'+i,['草莓球','巧克力球','香草球'][i],toyArt(v))):ribbons.map((r,i)=>choice('top'+i,['蝴蝶结','小花','小星星'][i],r))).join(''):
      card('wrap',ice?['🛍️','装好带走']:['🎁','包上糖纸'])
    t.view(step===0?(ice?'挑个蛋筒或小杯，拖到柜台上':'挑一根喜欢的糖，拖到柜台上'):step===1?(ice?'舀一个冰淇淋球，拖到蛋筒上':'给糖棒系个装饰，拖到糖上'):(ice?'把袋子拖到冰淇淋上，装好带走':'把糖纸拖到棒棒糖上，包好'),scene(),tray)
    if(step<2)bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .town-card',targetsSelector:'[data-drop="order"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>pick(id)})
    else bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .town-card',targetsSelector:'[data-drop="order"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:()=>wrap()})
  }
  function pick(id:string){
    if(step===0&&/^base[0-2]$/.test(id)&&bases[Number(id.at(-1))]){base=bases[Number(id.at(-1))];step=1;show();return}
    if(step===1&&/^top[0-2]$/.test(id)){extra=Number(id.at(-1));step=2;show()}
  }
  function wrap(){
    if(step!==2)return
    const price=ice?walletPrices.iceCream:walletPrices.lollipop
    if(t.life.bag[ice?'sundae':'lollipop']>=99){t.view('书包里已经装满啦',scene(),'');t.voice('inventoryFull');return}
    const payment=spendCoins(price,ice?'购买冰淇淋':'购买棒棒糖')
    if(!payment.ok){
      t.view(`${ice?'冰淇淋':'棒棒糖'} ${price} 🪙，还差 ${payment.missing} 🪙`,scene(),earnCoinsButton())
      t.voice('fatBunnyNeedCoins')
      t.listen(()=>{})
      return
    }
    step=3
    t.finish(ice?'冰淇淋买好啦':'棒棒糖包好啦',scene(),key,()=>{
      if(doActivity(t.life,t.place,key)===fullBagMessage){refundCoins(price);return false}
      if(ice)t.life.iceCreams.push({base:base as IceCream['base'],scoops:[toppings[extra] as 'pinkScoop'|'vanillaScoop'|'chocoScoop']})
      else t.life.candies.push({flavor:base as Candy['flavor'],ribbon:extra})
      return true
    })
  }
  show();t.voice(ice?'chooseIce':'makePop')
  t.listen(id=>{
    pick(id)
    if(step===2&&id==='wrap')wrap()
  })
}
function fishTank(t:TownTable){
  const fish:ToyItem[]=['redFish','blueFish','yellowFish'],spots=[[22,57],[52,31],[77,67]]
  const fishArt=(kind:ToyItem)=>{
    const filter=kind==='blueFish'?'hue-rotate(188deg) saturate(1.15)':kind==='yellowFish'?'hue-rotate(14deg) saturate(1.35) brightness(1.12)':'none'
    return '<img class="tour-art fish-art" alt="" draggable="false" src="'+tourURL('goldfish')+'" style="filter:'+filter+'">'
  }
  let before=spots.map((_,i)=>[14+i*30,34+i*14]),now=before,count=0
  function tank(){
    return '<div class="fish-tank">'+spots.map(([x,y],i)=>'<button type="button" class="feed-spot" style="left:'+x+'%;top:'+y+'%" aria-label="投鱼食到'+(i+1)+'处" data-town="feed'+i+'"></button>').join('')+
      fish.map((v,i)=>'<i class="swimmer" style="--from-x:'+before[i][0]+'%;--from-y:'+before[i][1]+'%;left:'+now[i][0]+'%;top:'+now[i][1]+'%">'+fishArt(v)+'</i>').join('')+
      (count<3?touch('food','拿鱼食',cutout('grain'),'fish-food'):'')+'</div>'
  }
  function feed(i:number){
    if(count>=3)return
    const [x,y]=spots[i];before=now;now=[[-9,7],[8,-9],[5,12]].map(([dx,dy])=>[x+dx,y+dy]);count++;show()
  }
  function show(){
    t.view('把鱼食拖到水里，看小鱼游过来',tank(),count?card('keep',['👋','再见小鱼']):'',undefined,count>2?'keep':undefined)
    if(count<3)bindDragToTargets({root:t.root,sourcesSelector:'.fish-food',targetsSelector:'.feed-spot',
      signal:t.stepSignal(),foley:t.foley,onDrop:(_id,target)=>feed(Number(target.slice(4)))})
  }
  show();t.voice('try-fish')
  t.listen(id=>{
    if(id==='keep'&&count){complete(t,'fish',tank(),'三条小鱼吃饱啦');return}
    if(/^feed[0-2]$/.test(id))feed(Number(id.slice(-1)))
  })
}
function bedroom(t:TownTable,key:'bear'|'basket'){
  const bear=key==='bear',items=bear?['🎀','🧣','🌼']:['🥄','🧻','🥛']
  const names=bear?['蝴蝶结','小围巾','小花']:['小勺子','餐巾','牛奶']
  const picked=new Set<number>()
  let peeking=false
  const scene=()=>'<div class="bedroom-toy'+(peeking?' peekaboo':'')+'" data-drop="toy">'+(bear?toyArt('bear'):itemArt('basket'))+
    [...picked].map((i,slot)=>'<i class="packed-extra extra-'+slot+'">'+tileArt(items[i])+'</i>').join('')+(peeking?'<b class="peek-heart">'+cutout('heart')+'</b>':'')+'</div>'
  function show(){
    const options=peeking?card('take',['🫂','抱抱小熊']):items.map((item,i)=>card('pick'+i,[item,names[i]],picked.has(i))).join('')+
      card('ready',bear?['🙈','躲猫猫']:['🧺','提起来'],!picked.size)
    t.view(peeking?'找到小熊，抱一抱':bear?'把装扮拖到小熊身上':'把想带的东西拖进篮子',scene(),options)
    if(!peeking)bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .town-card',targetsSelector:'[data-drop="toy"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>add(id)})
  }
  function add(id:string){
    if(peeking||!/^pick[0-2]$/.test(id))return
    picked.add(Number(id.slice(-1)));show()
  }
  show();t.voice(bear?'try-bear':'try-basket');t.listen(id=>{
    if(!peeking&&/^pick[0-2]$/.test(id)){add(id);return}
    if(id==='ready'&&picked.size){if(bear){peeking=true;show()}else complete(t,key,scene(),'小菜篮装好了');return}
    if(peeking&&id==='take')complete(t,key,scene(),'找到小熊啦')
  })
}
function playground(t:TownTable,key:'slide'|'skate'){
  const sliding=key==='slide'
  let seat=0,step=0
  const latched=new Set<string>()
  const skin=()=>seat===0?avatarIcon(70):toyArt('bear')
  function scene(){
    if(sliding)return '<div class="little-slide" data-step="'+step+'"><svg viewBox="0 0 300 150" preserveAspectRatio="none" aria-hidden="true"><path d="m35 126 40-94h63q28 65 102 97h34" fill="none" stroke="#b88050" stroke-width="20"/><path d="m76 33 62-1q28 65 104 94h32" fill="none" stroke="#f3c352" stroke-width="15"/><path d="m48 103 14 5m-5-25 15 5m-6-26 15 5" stroke="#79a9a2" stroke-width="8"/></svg><i class="slide-rider">'+skin()+'</i></div>'
    return '<div class="skate-pair" style="--boot-filter:hue-rotate('+(seat*85)+'deg)">'+['left','right'].map(side=>'<button type="button" data-town="'+side+'" aria-label="'+(side==='left'?'左脚':'右脚')+'扣好鞋扣"'+(!step||latched.has(side)?' disabled':'')+'>'+toyArt('skate')+(latched.has(side)?'<b>✓</b>':'')+'</button>').join('')+'</div>'
  }
  function show(){
    const options=step===0?(sliding?choice('pick0','兔兔滑',avatarIcon(60))+choice('pick1','小熊滑',toyArt('bear')):card('pick0',['🌸','粉鞋'])+card('pick1',['🌿','绿鞋'])+card('pick2',['🌊','蓝鞋'])):
      sliding?card(step===1?'climb':'slide',step===1?['🪜','爬上楼梯']:['🛝','滑下来']):latched.size===2?card('roll',['🛼','去滑一圈']):''
    t.view(!step?(sliding?'谁先滑？':'选一双鞋'):sliding?(step===1?'爬上楼梯':'准备，滑下来'):'点两只鞋，扣好鞋扣',scene(),options)
  }
  show();t.voice('pickBuddy');t.listen(id=>{
    if(!step&&/^pick[0-2]$/.test(id)){seat=Number(id.at(-1));step=1;show();if(!sliding)t.voice('tieShoes');return}
    if(sliding&&id==='climb'&&step===1){step=2;show();return}
    if(sliding&&id==='slide'&&step===2){step=3;complete(t,key,scene(),'哧溜，滑到底啦');return}
    if(!sliding&&step&&(id==='left'||id==='right')){latched.add(id);show();return}
    if(!sliding&&latched.size===2&&id==='roll')complete(t,key,scene(),'两只鞋都扣好啦')
  })
}
export function handsOn(t:TownTable,key:HandKey){
  if(key==='eatIce'||key==='shareFruit')return tasteSnack(t,key)
  if(key==='fish')return fishTank(t)
  if(key==='iceBuy'||key==='lollipop')return sweets(t,key)
  if(key==='bear'||key==='basket')return bedroom(t,key)
  if(key==='slide'||key==='skate')return playground(t,key)
  const ingredient=key==='redMeal'?'🍅':key==='greenMeal'?'🥬':'🍜'
  let step=0
  function meal(){return '<div class="noodle-bowl" data-drop="bowl">'+object(step===0?ingredient:'🍜',step?'♨':'')+(step?'<i>'+ingredient+'</i>':'')+'</div>'}
  function show(){
    t.view(step?'和奶奶一人尝一口':'把食材拖进锅里',meal(),step?card('taste',['🥢','尝面条']):card('give',[ingredient,'递给奶奶']))
    if(!step)bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .town-card',targetsSelector:'[data-drop="bowl"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:()=>{step=1;show()}})
  }
  show();t.voice('try-cookGrand')
  t.listen(id=>{if(!step&&id==='give'){step=1;show()}else if(step&&id==='taste')complete(t,key,meal(),'和奶奶一起吃面啦')})
}
function tasteSnack(t:TownTable,key:'eatIce'|'shareFruit'){
  const ice=key==='eatIce',eaten=new Set<number>(),fruit=['apple','pear','orange'] as const
  const dessert=t.life.iceCreams[0]??{base:'cup',scoops:['vanillaScoop']}
  const fruitArt=(i:number)=>fruit[i]==='orange'?itemArt('orange'):tileArt(i===0?'🍎':'🍐')
  const plated=[-1,-1]
  let selected=-1
  function scene(){
    if(ice)return '<div class="taste-cup">'+toyArt(dessert.base)+[0,1,2].map(i=>{
      const scoop=dessert.scoops[i%dessert.scoops.length]
      return '<button type="button" class="ice-bite bite-'+i+(scoop==='mintScoop'?' mint':'')+'" data-town="bite'+i+'" aria-label="尝一口冰淇淋"'+(eaten.has(i)?' disabled':'')+'>'+toyArt(scoop==='mintScoop'?'vanillaScoop':scoop)+'</button>'
    }).join('')+(dessert.fruit&&!eaten.size?'<i class="ice-fruit">'+(dessert.fruit==='cherry'?tileArt('🍒'):itemArt('berry'))+'</i>':'')+'</div>'
    return '<div class="family-supper">'+['👴🏻','👵🏻'].map((who,i)=>'<button type="button" class="family-seat" data-town="guest'+i+'" data-drop="plate'+i+'" aria-label="'+(i?'奶奶':'爷爷')+'的餐盘"'+(selected<0||plated[i]>=0?' disabled':'')+'><b>'+tileArt(who)+'</b><i>'+(plated[i]>=0?fruitArt(plated[i]):itemArt('plate'))+'</i></button>').join('')+'</div>'
  }
  function show(){
    const options=ice?'':fruit.map((_,i)=>choice('fruit'+i,['苹果','梨','橘子'][i],fruitArt(i),plated.includes(i))).join('')
    const target=ice?'bite'+[0,1,2].find(i=>!eaten.has(i)):selected<0?'fruit0':'guest'+plated.indexOf(-1)
    t.view(ice?'想先尝哪一口？':'把水果拖到爷爷奶奶的盘子里',scene(),options,undefined,target)
    if(!ice&&selected>=0)bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .town-card',targetsSelector:'.family-seat',
      signal:t.stepSignal(),foley:t.foley,onDrop:(_id,hot)=>plate(Number(hot.slice(5)))})
  }
  function plate(index:number){
    if(selected<0||plated[index]>=0)return
    plated[index]=selected;selected=-1
    if(plated.every(v=>v>=0))finished();else show()
  }
  function finished(){t.finish(ice?'冰冰甜甜':'大家都有水果啦',scene(),key,()=>!!shareSnack(t.life,t.place,ice?'sundae':'fruitBasket'))}
  show();t.voice(ice?'tasteIce':'shareSlices')
  t.listen(id=>{
    if(ice&&/^bite[0-2]$/.test(id)){eaten.add(Number(id.at(-1)));if(eaten.size===3)finished();else show();return}
    if(!ice&&/^fruit[0-2]$/.test(id)){selected=Number(id.at(-1));show();return}
    if(!ice&&/^guest[01]$/.test(id))plate(Number(id.at(-1)))
  })
}

