import { avatarIcon, icon } from './art'
import { roomImage } from './indoors'
import { breadNames, doActivity, itemNames, note, type Bread, type Memories } from './state'
import { sticker } from './stickers'
import { control, type Table } from './studio-controls'
import { actorImage } from './travel-outfit'
import { carriedArt, itemArt, spriteAt } from './picnic-art'
import {earnCoinsButton,spendCoins,walletBalance,walletPrices} from './wallet'
import { bindDragToTargets } from './gesture'
import { playFoley } from './foley'

const action=(key:string,label:string,art:string,disabled=false)=>control(key,label,art+'<span>'+label+'</span>','class="life-go"'+(disabled?' disabled':''))
const label=(key:string,name:string,art:string,selected:boolean)=>control(key,name,art+'<span>'+name+'</span>','aria-pressed="'+selected+'"')
const portrait=(source:string,box:string,width:number,height:number)=>'<svg viewBox="'+box+'" aria-hidden="true"><image href="'+source+'" width="'+width+'" height="'+height+'"/></svg>'
const pieces=(kind:'tomato'|'greens',count:number)=>Array.from({length:count},(_,i)=>spriteAt(kind,76+i*20,6-i%2*5,44)).join('')

export function weighVegetables(t:Table,kind:'tomato'|'greens') {
  const name=itemNames[kind],roomLeft=99-t.life.bag[kind],max=Math.min(3,roomLeft)
  let count=0, packed=false
  t.body.innerHTML=`<div class="weigh-counter"><svg class="produce-scale" viewBox="0 0 240 157" role="img" aria-label="空秤">
    <ellipse cx="119" cy="146" rx="69" ry="7" fill="#7c67452b"/><path d="M81 76q2-9 13-9h52q10 0 13 9l13 60q1 7-7 7H75q-7 0-6-7Z" fill="#729f91" stroke="#486f66" stroke-width="3"/>
    <path d="M64 47h112l-9 15q-2 4-9 4H81q-6 0-9-5Z" fill="#e4e6d9" stroke="#7e8e81" stroke-width="3"/><rect x="110" y="65" width="18" height="9" rx="3" fill="#5a7065"/>
    <circle cx="120" cy="105" r="28" fill="#fef6db" stroke="#577969" stroke-width="3"/>
    <path d="m100 111 4-2m1-16 3 3m12-12v6m15 3-3 4m7 14-4-2" stroke="#9a845d" stroke-width="2.8"/>
    <g class="scale-needle"><path d="m118 105 2-22 3 22Z" fill="#c66750"/><circle cx="120" cy="105" r="4" fill="#91644d"/></g>
    <g class="scale-goods"></g></svg></div>
    <div class="life-choices weigh-buttons">${action('add','放'+name,sticker(kind,43),max===0)}${action('pack','装进篮子',sticker('basket',43),true)}</div>
    <div class="portion-dots" role="status"></div><p class="studio-notice" role="status"></p>`
  const add=t.body.querySelector<HTMLButtonElement>('[data-studio="add"]')!,pack=t.body.querySelector<HTMLButtonElement>('[data-studio="pack"]')!
  function update() {
    t.body.querySelector('.scale-goods')!.innerHTML=pieces(kind,count)
    t.body.querySelector<SVGGElement>('.scale-needle')!.style.transform='rotate('+(-68+count*45)+'deg)'
    const meaning='秤上有'+count+'份'+name
    t.body.querySelector('.produce-scale')!.setAttribute('aria-label',meaning)
    const dots=t.body.querySelector('.portion-dots')!;dots.setAttribute('aria-label',meaning)
    dots.innerHTML=max?Array.from({length:max},(_,i)=>'<i class="'+(i<count?'lit':'')+'"></i>').join(''):'书包里已经装满啦'
    const price=count*walletPrices[kind]
    pack.setAttribute('aria-label',count?`支付${price}金币，装进篮子`:'装进篮子')
    t.body.querySelector('.studio-notice')!.textContent=count?`${count} 份共 ${price} 🪙 · 钱包有 ${walletBalance()} 🪙`:''
    add.disabled=count>=max;pack.disabled=!count
  }
  update();t.voice('weighVeg')
  bindDragToTargets({root:t.body,sourcesSelector:'[data-studio="add"]',targetsSelector:'.produce-scale',
    signal:t.signal,foley:kind=>playFoley(kind,t.sound()),idAttribute:'studio',onDrop:()=>{if(!packed&&count<max){count++;update()}}})
  t.clicks(key=>{
    if(packed)return
    if(key==='add'&&count<max){count++;update();return}
    if(key==='pack'&&count){
      const price=count*walletPrices[kind]
      const payment=spendCoins(price,`购买${count}份${name}`)
      if(!payment.ok){
        const notice=t.body.querySelector<HTMLElement>('.studio-notice')!
        notice.innerHTML=`还差 ${payment.missing} 🪙。`+earnCoinsButton()
        t.voice('fatBunnyNeedCoins')
        return
      }
      packed=true;t.life.bag[kind]+=count
      note(t.life,'market','称了'+count+'份'+name+'，装进了菜篮',kind)
      t.save();t.done(kind,kind)
    }
  })
}

export function bakery(t:Table) {
  const breads=Object.keys(breadNames) as Bread[]
  let chosen:Bread|null=null, packed=false
  t.body.innerHTML=`<div class="bread-counter"><div class="bread-rack life-choices">${breads.map(key=>label(key,breadNames[key],itemArt(key),false)).join('')}</div>
    <div class="bakery-bag" aria-hidden="true"><span></span></div></div>
    <div class="life-footer">${action('pack','装进纸袋',sticker('bag',35),true)}</div><p class="studio-notice" role="status"></p>`
  const pack=t.body.querySelector<HTMLButtonElement>('[data-studio="pack"]')!
  if(t.life.bag.bun>=99)t.body.querySelector('.studio-notice')!.textContent='书包里的面包装满啦'
  t.voice('chooseBread')
  t.clicks((key,button)=>{
    if(packed)return
    if(Object.hasOwn(breadNames,key)){
      chosen=key as Bread
      t.body.querySelectorAll('.bread-rack button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
      t.body.querySelector('.bakery-bag span')!.innerHTML=itemArt(chosen)
      pack.disabled=t.life.bag.bun>=99
    }else if(key==='pack'&&chosen&&t.life.bag.bun<99){
      const payment=spendCoins(walletPrices.bakeryBread,'购买'+breadNames[chosen])
      if(!payment.ok){
        t.body.querySelector<HTMLElement>('.studio-notice')!.innerHTML=`面包 ${walletPrices.bakeryBread} 🪙，还差 ${payment.missing} 🪙。`+earnCoinsButton()
        t.voice('fatBunnyNeedCoins')
        return
      }
      packed=true;t.life.bag.bun++;t.life.breads.push(chosen)
      note(t.life,'mall','在面包店挑了'+breadNames[chosen],'bun');t.save();t.done('bun',chosen)
    }
  })
}

function picnicMenu(life:Memories) {
  const options:Record<string,string>={apple:'苹果'}
  if(life.bag.bun>life.breads.length)options.roll=breadNames.roll
  for(const kind of life.breads)options[kind]=breadNames[kind]
  if(life.bag.sundae)options.sundae=itemNames.sundae
  if(life.bag.lollipop)options.lollipop=itemNames.lollipop
  return options
}
export function picnic(t:Table) {
  let snack='', served=false
  let dragAbort:AbortController|undefined
  let menu=picnicMenu(t.life)
  const buddies:Record<string,string>={bear:'小熊'}
  if(t.life.bag.bunnyPlush)buddies.bunnyPlush=itemNames.bunnyPlush
  if(t.life.bag.pandaPlush)buddies.pandaPlush=itemNames.pandaPlush
  let buddy='bear'
  function render() {
    const guest=(key:string,name:string,art:string)=>control(key,'分给'+name,art+'<i class="snack-plate"></i><span>'+name+'</span>','class="picnic-guest"'+(!snack?' disabled':''))
    const guests=Object.keys(buddies).length>1?'<div class="life-choices picnic-friends">'+Object.entries(buddies).map(([id,name])=>label('friend-'+id,'邀请'+name,carriedArt(id,t.life,30),id===buddy)).join('')+'</div>':''
    t.body.innerHTML=`${guests}<div class="picnic-mat">${guest('tutu','兔兔',avatarIcon(104))}${guest('buddy',buddies[buddy],carriedArt(buddy,t.life,89))}</div>
      <div class="life-choices picnic-menu">${Object.entries(menu).map(([key,name])=>label(key,name,carriedArt(key,t.life,40),key===snack)).join('')}</div>`
    dragAbort?.abort();dragAbort=new AbortController()
    bindDragToTargets({root:t.body,sourcesSelector:'.picnic-menu button',targetsSelector:'.picnic-guest',
      signal:dragAbort.signal,foley:kind=>playFoley(kind,t.sound()),idAttribute:'studio',onDrop:(id,target)=>{snack=id;serve(target==='tutu'?'tutu':'buddy')}})
  }
  function serve(guestKey:string){
    if(!snack||served||!(guestKey==='tutu'||guestKey==='buddy'))return
    const portion=carriedArt(snack,t.life,42)
    if(Object.hasOwn(breadNames,snack)){
      if(!t.life.bag.bun)return
      const at=t.life.breads.indexOf(snack as Bread)
      if(at>=0)t.life.breads.splice(at,1)
      t.life.bag.bun--
    }else if(snack==='sundae'||snack==='lollipop'){
      if(!t.life.bag[snack])return
      t.life.bag[snack]--
      if(snack==='sundae')t.life.iceCreams.shift()
      else t.life.candies.shift()
    }
    served=true
    const button=t.body.querySelector<HTMLButtonElement>('[data-studio="'+guestKey+'"]')
    if(button){button.querySelector('.snack-plate')!.innerHTML=portion;button.classList.add('got-snack')}
    t.body.querySelectorAll<HTMLButtonElement>('.picnic-guest').forEach(b=>{b.disabled=true})
    t.body.querySelector('.picnic-friends')?.remove()
    note(t.life,'home','给'+(guestKey==='buddy'?buddies[buddy]:'兔兔')+'分了'+menu[snack],snack)
    t.body.querySelector('.picnic-menu')!.innerHTML=action('again','再分一份',icon('replay',28))+action('done','吃好啦',icon('check',28))
    t.save();t.voice('picnicDone')
  }
  render();t.voice('picnic')
  t.clicks((key,button)=>{
    if(served){
      if(key==='done')t.done('picnicDone','picnic')
      if(key==='again'){served=false;snack='';menu=picnicMenu(t.life);render();t.voice('picnic')}
      return
    }
    if(key.startsWith('friend-')&&Object.hasOwn(buddies,key.slice(7))){
      buddy=key.slice(7);render();t.body.querySelector<HTMLButtonElement>('[data-studio="friend-'+buddy+'"]')?.focus({preventScroll:true});return
    }
    if(Object.hasOwn(menu,key)){
      snack=key;t.body.querySelectorAll('.picnic-menu button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
      t.body.querySelectorAll<HTMLButtonElement>('.picnic-guest').forEach(b=>b.disabled=false);t.voice('giveSnack');return
    }
    serve(key)
  })
}

export function setTable(t:Table) {
  const faces=[
    ['tutu','兔兔',portrait(actorImage(),'198 35 178 178',570,724)],
    ['grandma','奶奶',portrait(roomImage('grand',0),'404 28 144 144',900,500)],
    ['grandpa','爷爷',portrait(roomImage('grand',1),'632 55 142 142',900,500)]
  ]
  const set=new Set<string>()
  t.body.innerHTML=`<div class="family-table">${faces.map(([key,name,face])=>control(key,'给'+name+'摆筷子','<i class="seat-face">'+face+'</i><span>'+name+'</span><i class="dinner-plate"></i>','class="family-seat"')).join('')}</div>
    <div class="life-footer" role="status"><button type="button" class="chopstick-stack" data-studio="chopsticks" aria-label="拿起一双筷子">${sticker('table',50)}</button></div>`
  t.voice('setPlaces')
  function setSeat(key:string){
    if(!faces.some(([id])=>id===key)||set.has(key))return
    set.add(key)
    const button=t.body.querySelector<HTMLButtonElement>('[data-studio="'+key+'"]')
    if(button){button.classList.add('is-set');button.disabled=true}
    if(set.size===3){
      doActivity(t.life,'grand','table')
      const dish=t.life.meal.endsWith('饺子')?'dumplings':'meal'
      t.body.querySelectorAll('.dinner-plate').forEach(p=>{p.innerHTML=sticker(dish,43)})
      t.body.querySelector('.life-footer')!.innerHTML=action('done','开饭啦',sticker(dish,34))
      t.save();t.voice('table')
    }
  }
  bindDragToTargets({root:t.body,sourcesSelector:'[data-studio="chopsticks"]',targetsSelector:'.family-seat',
    signal:t.signal,foley:kind=>playFoley(kind,t.sound()),idAttribute:'studio',onDrop:(_id,target)=>setSeat(target)})
  t.clicks((key,button)=>{
    if(key==='done'&&set.size===3){t.done('table','table');return}
    setSeat(key)
  })
}
