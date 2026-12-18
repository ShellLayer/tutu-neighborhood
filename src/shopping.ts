import { itemArt } from './picnic-art'
import type { Item, Memories } from './state'
import { toySceneURL } from './toy-scene'
import { cutout } from './tour-art'
import { card, shuffle, touch, type TownTable } from './town-table'
import { tapNote } from './music'
import {cartTotal,earnCoinsButton,refundCoins,spendCoins,walletBalance,walletPrices} from './wallet'
import { bindDragToTargets } from './gesture'
import { haptic } from './motion'

const goods={
  tomato:['番茄','tomato'],greens:['青菜','cabbage'],bun:['面包','bun'],fruitBasket:['水果篮','fruits'],
  bunnyPlush:['小兔娃娃','bunny'],pandaPlush:['熊猫娃娃','panda'],bear:['小熊','teddy']
} as const satisfies Partial<Record<Item,[string,string]>>
type Product=keyof typeof goods
type Shop='goShopping'|'shopList'|'weighVeg'|'fruitShop'|'toyShop'|'cashier'
const grocery:Product[]=['tomato','greens','bun','fruitBasket']
const plush:Product[]=['bunnyPlush','pandaPlush','bear']
const picture=(id:Product)=>cutout(goods[id][1])

function fits(life:Memories,cart:Product[]){
  return cart.every(product=>life.bag[product]+cart.filter(p=>p===product).length<=(product==='bear'?1:99))
}
function takeHome(life:Memories,cart:Product[]){
  if(!fits(life,cart))return false
  for(const product of cart){
    life.bag[product]++
    if(product==='bun')life.breads.push('roll')
  }
  return true
}

export function shopping(t:TownTable,key:Shop){
  const market=key==='weighVeg'||key==='fruitShop'
  const store=key==='toyShop'?'mall':market?'market':'supermarket'
  const shelves:Product[]=key==='toyShop'?plush:key==='weighVeg'?['tomato','greens']:grocery
  const order=key==='shopList'?shuffle(grocery.filter(id=>fits(t.life,[id]))).slice(0,3):[]
  const cart:Product[]=[]
  const fruit=key==='fruitShop'
  const fruitNames=['苹果','梨','橘子']
  const picked:number[]=[]
  const itemImage=(i:number)=>fruit?[cutout('apple'),cutout('pear'),itemArt('orange')][i]:picture(shelves[i])
  const inBasket=()=>fruit?picked.map(itemImage).join(''):cart.map(picture).join('')
  function vessel(type:string){
    return '<div class="day-cart '+type+'">'+cutout(type)+'<div>'+inBasket()+'</div></div>'
  }
  function choose(){
    t.backdrop(toySceneURL(store==='supermarket'?'shop':'market'))
    const full=cart.length===3
    const available=fruit?fruitNames:shelves.map(id=>goods[id][0])
    const canBuy=(i:number)=>fruit?!picked.includes(i):!full&&fits(t.life,[...cart,shelves[i]])
    const ready=fruit?picked.length===3:order.length?cart.length===order.length:key==='weighVeg'?cart.length===2:cart.length>0
    const items=available.map((name,i)=>{
      const price=fruit?'':'<em class="goods-price">'+walletPrices[shelves[i]]+' 🪙</em>'
      return touch('buy'+i,name+(fruit?'':`，${walletPrices[shelves[i]]}金币`),itemImage(i)+price,'shop-pick',!canBuy(i))
    }).join('')
    const list=order.length?'<div class="order-note">'+order.map(id=>'<span class="'+(cart.includes(id)?'collected':'')+'">'+picture(id)+'</span>').join('')+'</div>':''
    const first=order.find(id=>!cart.includes(id))
    const target=first?shelves.indexOf(first):available.findIndex((_,i)=>canBuy(i))
    const undo=key==='toyShop'?'':card('undo',['↶','放回去'],!cart.length&&!picked.length)
    const next=market?card('checkout',['⚖️','称一称'],!ready):card('checkout',['🧾','去结账'],!ready)
    const title=ready?(market?'放上秤吧':'选好了，去结账'):(first?'照着图挑东西':'想买哪一样？')
    function add(i:number){
      if(!available[i]||!canBuy(i))return
      if(order.length&&(!order.includes(shelves[i])||cart.includes(shelves[i]))){
        t.voice('try-shopList');return
      }
      if(fruit)picked.push(i)
      else cart.push(shelves[i])
      if(t.sound())tapNote('xylophone')
      if(key==='toyShop'){wrap();return}
      choose()
      if(!market&&(cart.length===(order.length||3)||key==='goShopping'&&cart.length===1))t.voice('shoppingNext')
    }
    t.view(title,'<div class="day-store">'+list+'<div class="shop-shelf">'+items+'</div>'+vessel(market?'paperBag':'cart')+'</div>',
      undo+(key==='toyShop'?'':next),undefined,ready?'checkout':'buy'+target)
    bindDragToTargets({root:t.root,sourcesSelector:'.shop-pick',targetsSelector:'.day-cart',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>add(Number(id.slice(3)))})
    t.listen(id=>{
      if(id==='undo'){if(fruit)picked.pop();else cart.pop();choose();return}
      if(id==='checkout'&&ready){
        if(fruit)cart.push('fruitBasket')
        if(market)weigh()
        else scan()
        return
      }
      if(!/^buy[0-3]$/.test(id))return
      add(Number(id.slice(-1)))
    })
  }
  function weigh(){
    const weight=touch('scale','放上秤',cutout('scale'),'counter-scale')
    const bag=touch('bag','把袋子放上秤',vessel('paperBag'),'weigh-bag')
    t.view('把袋子拖到秤上，称一称','<div class="day-checkout">'+bag+weight+'</div>','',undefined,'scale')
    t.voice('weighGoods')
    bindDragToTargets({root:t.root,sourcesSelector:'.weigh-bag',targetsSelector:'[data-town="scale"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:()=>finishWeigh()})
    t.listen(id=>{if(id==='scale')finishWeigh()})
  }
  function finishWeigh(){
    pay('<div class="counter-scale weighed">'+cutout('scale')+'<div>'+inBasket()+'</div></div>')
  }
  function wrap(){
    const bows=['红色','蓝色','黄色'].map((name,i)=>touch('wrap'+i,name+'蝴蝶结',cutout('bow'),'bow-'+i)).join('')
    t.view('给玩具选个蝴蝶结，拖到玩具上','<div class="wrap-toy" data-drop="toy">'+picture(cart[0])+'</div>',bows,undefined,'wrap0')
    t.voice('shopWrap')
    bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .touch-piece',targetsSelector:'[data-drop="toy"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>wrapWith(Number(id.slice(-1)))})
    t.listen(id=>{if(/^wrap[0-2]$/.test(id))wrapWith(Number(id.slice(-1)))})
  }
  function wrapWith(i:number){
    pay('<div class="wrap-toy">'+picture(cart[0])+'<b class="bow-'+i+'">'+cutout('bow')+'</b></div>')
  }
  function scan(){
    t.backdrop(toySceneURL('shop'))
    const scanned=new Set<number>()
    function belt(){
      const items=cart.map((id,i)=>touch('scan'+i,'扫描'+goods[id][0],picture(id),'belt-item',scanned.has(i))).join('')
      const receipt=[...scanned].map(i=>picture(cart[i])).join('')
      const next=cart.findIndex((_,i)=>!scanned.has(i))
      t.view('把商品拖过扫码器，扫一扫','<div class="scanner-scene"><div class="cash-desk">'+cutout('register')+'<div class="receipt">'+receipt+'</div></div><div class="scan-zone" aria-hidden="true"></div><div class="conveyor">'+items+'</div></div>','',scanned.size,'scan'+next)
      bindDragToTargets({root:t.root,sourcesSelector:'.belt-item',targetsSelector:'.scan-zone',
        signal:t.stepSignal(),foley:t.foley,onDrop:id=>scanItem(Number(id.slice(4)))})
    }
    t.voice('scanGoods');belt()
    function scanItem(i:number){
      if(!cart[i]||scanned.has(i))return
      scanned.add(i)
      if(t.sound())tapNote('bell')
      if(scanned.size===cart.length)pay(vessel('cart'))
      else belt()
    }
    t.listen(id=>{if(/^scan[0-2]$/.test(id))scanItem(Number(id.slice(-1)))})
  }
  function pay(display:string){
    const roleplay=key==='cashier'
    const price=roleplay?0:cartTotal(cart)
    let paid=false
    const art=cutout('coin')+(roleplay?'<span>帮客人结账</span>':'<span>'+price+' 🪙</span>')
    t.view(roleplay?'帮客人结账':`共 ${price} 🪙 · 钱包有 ${walletBalance()} 🪙`,
      '<div class="day-checkout">'+display+touch('pay',roleplay?'帮客人结账':`支付${price}金币`,art,'day-coin')+'</div>','',undefined,'pay')
    t.voice(key==='toyShop'?'shopToyPay':'shopPay')
    t.listen(id=>{
      if(id!=='pay'||paid)return
      if(!roleplay&&walletBalance()<price){
          const missing=price-walletBalance()
          t.view(`还差 ${missing} 🪙，先去护眼打工吧`,display,earnCoinsButton())
          t.voice('fatBunnyNeedCoins')
          t.listen(()=>{})
          return
      }
      paid=true
      if(t.sound())tapNote('bell')
      t.foley('snap')
      const bag=key==='toyShop'?'giftBox':'paperBag'
      t.view('拿好袋子',touch('pack','拿好袋子',vessel(bag),'day-takeaway'),'',undefined,'pack')
      t.voice(key==='cashier'?'bagOrder':'packGoods')
      t.listen(last=>{
        if(last!=='pack')return
        if(key==='cashier'){
          t.finish('帮客人结好账啦',vessel(bag),'playDone')
          return
        }
        if(!fits(t.life,cart)){
          t.view('书包里已经装满啦，这次没有扣款',vessel(bag),'')
          t.voice('inventoryFull')
          t.listen(()=>{})
          return
        }
        const payment=spendCoins(price,'购买'+cart.map(id=>goods[id][0]).join('、'))
        if(!payment.ok){
          t.view(`余额刚刚有变化，还差 ${payment.missing} 🪙`,vessel(bag),earnCoinsButton())
          t.voice('fatBunnyNeedCoins')
          t.listen(()=>{})
          return
        }
        t.finish('买了'+cart.map(id=>goods[id][0]).join('、'),vessel(bag),'boughtGoods',()=>{
          const ok=takeHome(t.life,cart)
          if(!ok)refundCoins(price)
          return ok
        })
      })
    })
  }
  if(key==='cashier'){cart.push(...shuffle(grocery).slice(0,3));scan();return}
  const space=fruit?fits(t.life,['fruitBasket']):shelves.some(id=>fits(t.life,[id]))
  const availableVeg=t.life.bag.tomato+t.life.bag.greens<=196
  if(!space||key==='weighVeg'&&!availableVeg){
    t.view('书包里已经装满啦',cutout('paperBag'),'')
    t.voice('inventoryFull');t.listen(()=>{});return
  }
  choose()
}

export function sortBags(t:TownTable){
  const queue=shuffle(grocery),bags:Product[][]=[[],[]]
  const images=(i:number)=>grocery.slice(i*2,i*2+2).map(picture).join('')
  function show(){
    const sorting=queue.length>0
    const parcels=bags.map((bag,i)=>touch('bag'+i,i?'面包水果袋':'蔬菜袋',cutout('paperBag')+
      '<b>'+images(i)+'</b><i>'+bag.map(picture).join('')+'</i>','sorting-bag',!sorting)).join('')
    const center='<div class="sorting">'+parcels+'</div>'
    if(!sorting){t.finish('帮客人分装好了',center,'playDone');return}
    t.view('把商品拖进对应的袋子',center,touch('next','把商品放进袋子',picture(queue[0]),'pack-next'),undefined,'bag'+Math.floor(grocery.indexOf(queue[0])/2))
    bindDragToTargets({root:t.root,sourcesSelector:'.pack-next',targetsSelector:'.sorting-bag',
      signal:t.stepSignal(),foley:t.foley,onDrop:(_id,hot)=>{
        const slot=Math.floor(grocery.indexOf(queue[0])/2)
        if(hot!=='bag'+slot){t.voice('grocerySort');return}
        bags[slot].push(queue.shift()!)
        if(t.sound())tapNote('bell')
        show()
      }})
  }
  t.listen(id=>{
    const slot=Math.floor(grocery.indexOf(queue[0])/2)
    if(id!=='bag'+slot){t.voice('grocerySort');return}
    bags[slot].push(queue.shift()!)
    if(t.sound())tapNote('bell')
    show()
  })
  show()
}

export function toyPairs(t:TownTable){
  const deck=shuffle([...plush,...plush])
  const matched=new Set<number>(),shown=new Set<number>()
  let first=-1,second=-1
  function render(){
    const cards=deck.map((id,i)=>{
      const revealed=i===first||i===second||matched.has(i)
      const flipped=revealed!==shown.has(i)
      if(revealed)shown.add(i);else shown.delete(i)
      return touch('flip'+i,revealed?goods[id][0]:'翻开玩具',revealed?picture(id):cutout('giftBox'),(matched.has(i)?'paired ':'')+(flipped?'flip-in':''),revealed||second!==-1)
    }).join('')
    const center='<div class="toy-memory">'+cards+'</div>'
    if(matched.size===deck.length)t.finish('玩具都找到朋友啦',center,'playDone')
    else t.view('找两个一样的玩具',center,'',matched.size/2,'flip'+deck.findIndex((id,i)=>!matched.has(i)&&i!==first&&(first<0||deck[first]===id)))
  }
  t.listen(id=>{
    if(!/^flip[0-5]$/.test(id)||second!==-1)return
    const i=Number(id.slice(-1))
    if(i===first||matched.has(i))return
    if(first<0){first=i;render();return}
    if(deck[i]===deck[first]){
      matched.add(i);matched.add(first);first=-1
      if(t.sound())tapNote('bell')
      haptic()
      render()
    }else{
      second=i;render()
      const timer=window.setTimeout(()=>{first=second=-1;render()},1100)
      t.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
    }
  })
  render()
}
