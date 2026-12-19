import { card, object, touch, type TownTable } from './town-table'
import { itemArt, toyArt, tileArt } from './picnic-art'
import { takeBread } from './town-food'
import { type Item, breadNames } from './state'
import { cutout } from './tour-art'
import { tapNote } from './music'
import { bindDragToTargets } from './gesture'

export function playWithBag(t:TownTable,key:'snackTime'|'jamToast'|'teaParty'|'washVeg'|'basketGame',item?:Item){
  switch(key){
    case 'teaParty':return teaParty(t,item)
    case 'basketGame':return shop(t)
    case 'washVeg':return vegetables(t,item)
    case 'jamToast':return spread(t,item==='bun')
    case 'snackTime':return candy(t)
  }
}

function teaParty(t:TownTable,item?:Item){
  const friend=item==='pandaPlush'?'panda':item==='bunnyPlush'?'bunny':'bear'
  const name=friend==='panda'?'熊猫':friend==='bunny'?'小兔':'小熊'
  const props=['bow','hat','scarf']
  let accessory='',drink='',dancing=false
  function toy(){
    const gear=accessory?'<b class="wear-'+accessory+'">'+cutout(accessory)+'</b>':''
    return touch('hug','抱抱'+name,toyArt(friend)+gear+(dancing?'<b class="hug-heart">'+cutout('heart')+'</b>':'')+
      (drink?'<b class="cup">'+itemArt(drink==='milk'?'glassMilk':'glassWater')+'</b>':''),'party-friend '+(dancing?'cuddle':''),!accessory||!!drink)
  }
  function show(){
    const dress=props.map((p,i)=>touch(p,['蝴蝶结','小帽子','围巾'][i],cutout(p),accessory===p?'chosen':'')).join('')
    const options=dancing?card('milk',['🥛','牛奶'])+card('water',['💧','清水']):dress
    t.view(dancing?'请它喝什么呢？':accessory?'点一点，抱抱它':'把装扮拖给'+name,'<span class="party-target" data-drop="friend">'+toy()+'</span>',options,undefined,dancing?'milk':accessory?'hug':'hat')
    bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .touch-piece',targetsSelector:'[data-drop="friend"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>choose(id)})
  }
  function choose(id:string){
    if(props.includes(id)&&!dancing){accessory=id;show()}
    else if(id==='hug'&&accessory){dancing=true;show()}
    else if(dancing&&(id==='milk'||id==='water')){
      drink=id
      t.finish('和'+name+'开了茶会',toy(),'playDone')
    }
  }
  t.voice('bagPlush');show()
  t.listen(choose)
}

function candy(t:TownTable){
  const sweet=t.life.candies[0],flavor=sweet?.flavor??'pinkPop'
  const ribbon=['🎀','🌼','⭐'][sweet?.ribbon??0]
  let bites=0
  function show(){
    const treat=toyArt(flavor)+(bites===0?'<b>'+tileArt(ribbon)+'</b>':'')
    t.view(bites?'尝尝棒棒糖':'点蝴蝶结，打开糖纸',touch('taste','尝一口',treat,'big-pop taste-'+bites),'',undefined,'taste')
  }
  show()
  t.listen(id=>{
    if(id!=='taste')return
    if(++bites<4){show();return}
    t.finish('甜甜的棒棒糖',object('💗'),'playDone',()=>{
      if(!t.life.bag.lollipop)return false
      t.life.bag.lollipop--;t.life.candies.shift();return true
    })
  })
}

function spread(t:TownTable,fromBag:boolean){
  const loaf=fromBag?t.life.breads[0]??'roll':'toast'
  const fruit=['berry','orange','grapes'] as const
  const covered=new Map<number,number>()
  const eaten=new Set<number>()
  let choice=-1
  function show(){
    const ready=covered.size===3
    const parts=[0,1,2].map(i=>{
      const f=covered.get(i)
      const jam=f===undefined?'':'<b class="jam-'+f+'">'+itemArt(fruit[f])+'</b>'
      return touch('slice'+i,ready?'吃一口':'抹果酱',itemArt(loaf)+jam,'bread-slice '+(eaten.has(i)?'finished':''),eaten.has(i)||!ready&&choice<0)
    }).join('')
    const fruits=fruit.map((f,i)=>touch('spread'+i,['草莓酱','橘子酱','葡萄酱'][i],itemArt(f),choice===i?'chosen':'')).join('')
    const target=[0,1,2].find(i=>ready?!eaten.has(i):!covered.has(i))
    t.view(ready?'开动啦':choice<0?'挑喜欢的果酱，拖到面包上':'涂在面包上','<div class="bread-plate">'+parts+'</div>',ready?'':fruits,undefined,choice<0?'spread0':'slice'+target)
    if(!ready)bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .touch-piece',targetsSelector:'.bread-slice',
      signal:t.stepSignal(),foley:t.foley,onDrop:(id,hot)=>{choice=Number(id.slice(-1));spreadOn(Number(hot.slice(5)))}})
  }
  function spreadOn(i:number){
    if(covered.size<3){
      if(covered.has(i))return
      covered.set(i,choice)
      if(covered.size===3)t.voice('bagEat')
    }else eaten.add(i)
    if(eaten.size===3)t.finish('吃完了果酱'+breadNames[loaf],object('💗'),'picnicDone',()=>!fromBag||takeBread(t.life,loaf))
    else show()
  }
  show()
  t.listen(id=>{
    const i=Number(id.slice(-1))
    if(/^spread[0-2]$/.test(id)){choice=i;show();return}
    if(!/^slice[0-2]$/.test(id)||choice<0)return
    spreadOn(i)
  })
}

function vegetables(t:TownTable,item?:Item){
  const tomato=item==='tomato'||!item,uncooked=tomato?'tomato':'greens'
  const finished=tomato?'soup':'dish'
  let stage=0
  const drops=new Set<number>()
  function show(){
    const water=[0,1,2].map(i=>touch('wash'+i,'洗一洗',tileArt('💦'),'rinse spot-'+i,drops.has(i))).join('')
    const food=stage===0?itemArt(uncooked):cutout(stage===1?(tomato?'halfTomato':'washed'):finished)
    const options=stage===1?card('cook',['👩🏻','请妈妈做饭']):stage===2?card('serve',['🍽️','盛出来']):''
    const hint=['点水花洗干净','一起做饭','盛到餐桌上','尝尝味道'][stage]
    const target=stage===0?'wash'+[0,1,2].find(i=>!drops.has(i)):['','cook','serve','eat'][stage]
    t.view(hint,'<div class="wash-board">'+touch('eat','尝尝味道',food,'wash-food',stage!==3)+(stage===0?water:stage===2?'<b>♨</b>':'')+'</div>',options,undefined,target)
    if(stage===0)bindDragToTargets({root:t.root,sourcesSelector:'.rinse',targetsSelector:'.wash-food',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>washAt(Number(id.slice(4)))})
  }
  function washAt(i:number){
    if(stage!==0||drops.has(i))return
    drops.add(i)
    if(drops.size===3){stage=1;t.voice('bagCook')}
    show()
  }
  show()
  t.listen(id=>{
    if(stage===0&&/^wash[0-2]$/.test(id)){
      washAt(Number(id.slice(-1)))
    }else if(id==='cook'&&stage===1)stage=2
    else if(id==='serve'&&stage===2){stage=3;t.voice('bagEat')}
    else if(id==='eat'&&stage===3){
      t.finish(tomato?'喝了番茄汤':'吃了清炒青菜',object('🍽️','光盘啦'),'picnicDone',()=>{
        if(!item)return true
        if(!t.life.bag[uncooked])return false
        t.life.bag[uncooked]--;return true
      })
      return
    }
    show()
  })
}

function shop(t:TownTable){
  const options=['🍅','🥬','🍊','🍓','🍇']
  const list=[...options]
  for(let i=list.length-1;i>0;i--){
    const n=Math.floor(Math.random()*(i+1))
    ;[list[i],list[n]]=[list[n],list[i]]
  }
  const packed:string[]=[]
  function basket(){
    return '<div class="packed-basket" data-drop="basket">'+itemArt('basket')+'<b>'+packed.map(v=>tileArt(v)).join('')+'</b></div>'
  }
  function show(){
    const target=list[packed.length]
    const goods=options.map((symbol,i)=>touch('buy'+i,['番茄','青菜','橘子','草莓','葡萄'][i],tileArt(symbol),'',packed.includes(symbol))).join('')
    t.view('找一样的，拖进篮子','<div class="shopping">'+basket()+'<b>'+tileArt(target)+'</b></div>',goods,packed.length,'buy'+options.indexOf(target))
    bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .touch-piece',targetsSelector:'[data-drop="basket"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>buy(Number(id.slice(3)))})
  }
  function buy(n:number){
    if(options[n]!==list[packed.length])return
    packed.push(options[n]);if(t.sound())tapNote('bell')
    if(packed.length===3)t.finish('装好了小菜篮',basket(),'bagTidy')
    else show()
  }
  t.listen(id=>{
    const n=Number(id.slice(-1))
    if(id!=='buy'+n)return
    buy(n)
  })
  show()
}
