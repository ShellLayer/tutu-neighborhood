import { avatarIcon, tutuPortrait } from './art'
import { sheet } from './creations'
import { toySceneURL } from './toy-scene'
import { tapNote } from './music'
import { itemArt } from './picnic-art'
import {earnCoinsButton,spendCoins,walletBalance,walletPrices} from './wallet'
import { caregivers, schoolStories, schoolSupplies, type SchoolSupply, type Caregiver, type SchoolTrip } from './state'
import { shopArt } from './shop-art'
import { card, shuffle, touch, type NextStop, type TownTable } from './town-table'
import type { OutingGame } from './town-games'
import { cutout, tourURL } from './tour-art'
import { visitClinic } from './clinic'
import { bindDragToTargets } from './gesture'

const gate:NextStop={place:'school',part:6,play:'schoolHello',tile:['🏫','去幼儿园']}
const classroom:NextStop={place:'school',part:0,tile:['📚','进教室']}
const doorstep:NextStop={place:'home',part:6,play:'dayStory',tile:['🏡','回家']}
const adults=Object.keys(caregivers) as Caregiver[]
const stories=Object.keys(schoolStories) as SchoolTrip['story'][]
const labels=['爱心','小云朵','小星星']
const badge=(index:number)=>cutout(['heartStamp','cloudStamp','starStamp'][index])

function group(content:string,style=''){
  return '<div class="family-trip '+style+'">'+content+'</div>'
}
function family(adult:Caregiver){
  return '<div class="family-trip together" data-drop="family">'+walkers(adult)+'</div>'
}
function walkers(adult:Caregiver){
  return '<div class="walking-pair">'+cutout('walk-'+adult)+avatarIcon(145)+'</div>'
}
function bag(mark:number){
  return '<span class="school-bag">'+cutout('backpack')+'<b>'+badge(mark)+'</b></span>'
}
function storyImage(t:TownTable,story:SchoolTrip['story']){
  const drawing=t.life.drawings.at(-1)
  if(story==='draw'&&drawing)return sheet(drawing)
  return cutout({draw:'palette',band:'xylophone',ball:'playBall'}[story])
}
function chooseStory(t:TownTable,next:(story:SchoolTrip['story'])=>void){
  const pictures=stories.map(id=>touch(id,schoolStories[id],storyImage(t,id),'school-choice')).join('')
  t.view('今天最喜欢哪件事？',group(pictures),'',undefined,'draw')
  t.voice('schoolStory')
  t.listen(id=>{if(stories.includes(id as SchoolTrip['story']))next(id as SchoolTrip['story'])})
}
function chooseAdult(t:TownTable,pickup:boolean,next:(adult:Caregiver)=>void){
  const buttons=adults.map(id=>touch(id,caregivers[id],cutout(id),'adult-card')).join('')
  t.view(pickup?'今天谁来接？':'和谁去上学？',group(buttons),'',undefined,t.life.schoolTrip?.adult??'mother')
  t.voice(pickup?'pickupWho':'try-schoolRun')
  t.listen(id=>{if(Object.hasOwn(caregivers,id))next(id as Caregiver)})
}

function supply(id:SchoolSupply){
  if(id==='water')return itemArt('water')
  return cutout({towel:'handTowel',book:'book',lunch:'lunchBag',bear:'teddy'}[id])
}
function unpacked(trip:SchoolTrip){
  const goods=trip.packed?.map(supply).join('')??''
  return '<div class="arrival-shelf">'+bag(trip.badge)+goods+(trip.spare?cutout(trip.spare):'')+'</div>'
}
function pack(t:TownTable,adult:Caregiver){
  const goods=Object.keys(schoolSupplies) as SchoolSupply[]
  const picked=new Set<SchoolSupply>()
  function show(){
    const contents=[...picked].map(supply).join('')
    const shelf=goods.map(id=>touch(id,schoolSupplies[id],supply(id),'',picked.has(id))).join('')
    const center=group(cutout(adult)+'<div class="packing-school" data-town="bag">'+cutout('backpack')+'<div>'+contents+'</div></div>'+tutuPortrait())
    const remaining=goods.find(id=>!picked.has(id))
    const marking=picked.size===3
    const marks=labels.map((label,i)=>touch('badge'+i,label,badge(i))).join('')
    t.view(marking?'给书包选个图案':'把三样东西拖进小书包',center,marking?marks:shelf,picked.size,marking?'badge0':remaining)
    if(!marking)bindDragToTargets({root:t.root,sourcesSelector:'.town-tray>.touch-piece',targetsSelector:'[data-town="bag"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>add(id)})
  }
  function add(id:string){
    if(picked.size>=3||!Object.hasOwn(schoolSupplies,id))return
    picked.add(id as SchoolSupply)
    if(t.sound())tapNote('bell')
    if(picked.size===3)t.voice('packMark')
    show()
  }
  show();t.voice('packSchool')
  t.listen(id=>{
    if(picked.size===3&&/^badge[0-2]$/.test(id)){
      const mark=Number(id.at(-1))
      t.view('带一双替换鞋',group(bag(mark)+avatarIcon(220)),touch('boots','黄雨靴',cutout('boots'))+touch('shoes','蓝鞋子',cutout('schoolShoes')),undefined,'shoes')
      t.voice('schoolShoes')
      t.listen(key=>{
        if(key!=='boots'&&key!=='shoes')return
        chooseTransport(t,{stage:'outbound',adult,transport:'walk',story:'draw',badge:mark,
          packed:[...picked],spare:key==='boots'?'boots':'schoolShoes'})
      })
      return
    }
    add(id)
  })
}

function chooseTransport(t:TownTable,trip:SchoolTrip){
  const ready=trip.stage==='outbound'&&trip.spare?group(bag(trip.badge)+cutout(trip.spare)+tutuPortrait()):family(trip.adult)
  t.view('怎么出发？',ready,touch('walk','牵手走路，免费',cutout('handHold'))+touch('bus',`坐公交车，${walletPrices.busFare}金币`,cutout('bus')+`<small>${walletPrices.busFare} 🪙</small>`),undefined,'walk')
  t.voice('schoolRide')
  t.listen(id=>{
    if(id!=='walk'&&id!=='bus')return
    const outbound=trip.stage==='outbound'
    function depart(){
      const title='和'+caregivers[trip.adult]+(id==='bus'?'坐车':'牵手')+(outbound?'去幼儿园':'回家')
      t.finish(title,family(trip.adult),outbound?'toGate':'toHouse',()=>{
        t.life.schoolTrip={...trip,transport:id as SchoolTrip['transport']}
        return true
      },outbound?gate:doorstep)
    }
    if(id==='bus')bus(t,trip.adult,depart,()=>crossStreet(t,trip,depart))
    else crossStreet(t,trip,depart)
  })
}

function crossStreet(t:TownTable,trip:SchoolTrip,arrive:()=>void){
  t.backdrop(tourURL(trip.stage==='inbound'?'toHome':'toSchool'))
  const hand=touch('hold','牵好手',cutout('handHold'))
  t.view('牵好大人的手',family(trip.adult),hand,undefined,'hold')
  t.voice('holdMe')
  let green=false,step=0
  function crossing(){
    const walker='<div class="street-pair crossing-'+step+'">'+walkers(trip.adult)+'</div>'
    const signal='<div class="walk-signal">'+cutout(green?'greenLight':'redLight')+'</div>'
    const steps=[0,1,2].map(i=>touch('foot'+i,'和家人向前走',shopArt('foot'),'footprint foot-'+i,!green||i!==step)).join('')
    t.view(green?'牵着手，点脚印一起走':'红灯，和家人等一等','<div class="school-crossing">'+signal+steps+walker+'</div>','',step,green?'foot'+step:undefined)
  }
  t.listen(id=>{
    if(id!=='hold')return
    t.voice('redWait');crossing()
    const timer=window.setTimeout(()=>{
      green=true
      crossing()
      t.voice('greenWalk')
    },3200)
    t.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
    t.listen(action=>{
      if(!green||action!=='foot'+step)return
      if(t.sound())tapNote('xylophone')
      if(++step===3){arrive();return}
      if(step===1)t.voice('walkSteps')
      crossing()
    })
  })
}

function bus(t:TownTable,adult:Caregiver,arrive:()=>void,walk:()=>void){
  t.backdrop(tourURL('busRide'))
  let seat=-1,buckled=false,boarding=false
  const price=walletPrices.busFare
  function fare(){
    const cardArt='<div class="bus-fare-card"><span>'+shopArt('bunny')+'</span><b>胖兔公交卡</b><small>滴 · '+price+' 🪙</small></div>'
    t.view(`公交卡连接胖兔钱包 · 余额 ${walletBalance()} 🪙`,cardArt,
      touch('fare',`刷公交卡，支付${price}金币`,cutout('ticket')+'<b>滴！刷卡</b>','bus-card')+
      touch('walk','不坐车，免费牵手走路',cutout('handHold')+'<b>免费步行</b>','bus-walk'),undefined,'fare')
    t.voice('busFare')
  }
  function render(){
    const seats=[0,1,2,3].map(i=>{
      const child=i===seat
      const together=seat!==-1&&i===(seat^1)
      const art=child?tutuPortrait():together?cutout(adult):'＋'
      return touch('seat'+i,'坐在这里',art,'bus-seat',seat!==-1)
    }).join('')
    const tray=seat===-1?touch('child','把兔兔带到座位',avatarIcon(70),'bus-child'):buckled?touch('leaveBus','牵手下车',cutout('handHold')):touch('buckle','扣好安全带',cutout('belt'))
    t.view(seat===-1?'把兔兔拖到一对座位上':buckled?'到站啦，牵好手':'扣好安全带',
      '<div class="bus-seats'+(buckled?' buckled':'')+'">'+seats+'</div>',tray,undefined,seat===-1?'seat0':buckled?'leaveBus':'buckle')
    if(seat===-1)bindDragToTargets({root:t.root,sourcesSelector:'.bus-child',targetsSelector:'.bus-seat',
      signal:t.stepSignal(),foley:t.foley,onDrop:(_id,hot)=>sit(Number(hot.slice(4)))})
  }
  function sit(index:number){
    if(seat!==-1)return
    seat=index;render();t.voice('seatBelt')
  }
  fare()
  t.listen(id=>{
    if(!boarding){
      if(id==='walk'){walk();return}
      if(id!=='fare')return
      const payment=spendCoins(price,'乘坐公交')
      if(!payment.ok){
    t.view(`刷卡余额不足，还差 ${payment.missing} 🪙`,'<div class="bus-fare-card"><span>'+shopArt('bunny')+'</span><b>可以打工充值，也可以免费步行</b></div>',
          earnCoinsButton()+touch('walk','免费牵手走路',cutout('handHold')+'<b>免费步行</b>','bus-walk'))
        t.voice('fatBunnyNeedCoins')
        return
      }
      boarding=true
      t.foley('snap')
      render();t.voice('boardBus')
      return
    }
    if(seat===-1&&/^seat[0-3]$/.test(id)){sit(Number(id.at(-1)))}
    else if(id==='buckle'&&seat!==-1){buckled=true;render();t.voice('busStop')}
    else if(id==='leaveBus'&&buckled)arrive()
  })
}

function hello(t:TownTable){
  const trip:SchoolTrip=t.life.schoolTrip?.stage==='outbound'?t.life.schoolTrip:
    {adult:'mother',transport:'walk',stage:'outbound',story:'draw',badge:0}
  t.backdrop(toySceneURL('school'))
    t.view('老师早！',group(avatarIcon(240)+touch('teacher','和老师打招呼',shopArt('waveHand'),'teacher-wave'),'morning-gate'),'',undefined,'teacher')
  t.voice('seeTeacher')
  t.listen(id=>{
    if(id!=='teacher')return
    t.view('和'+caregivers[trip.adult]+'说再见',family(trip.adult),touch('wave','挥挥手',shopArt('waveHand')),undefined,'wave')
    t.voice('teacherHello')
    t.listen(action=>{
      if(action!=='wave')return
      const hooks=shuffle([0,1,2]).map(i=>touch('hook'+i,labels[i]+'柜子',badge(i),'bag-hook')).join('')
      const bagDrag=touch('bag','把书包挂到小柜子',bag(trip.badge),'bag-drag')
      t.view('书包挂在哪个小柜子？把书包拖过去',group(hooks),bagDrag,undefined,'hook'+trip.badge)
      t.voice('hangPack')
      bindDragToTargets({root:t.root,sourcesSelector:'.bag-drag',targetsSelector:'.bag-hook',
        signal:t.stepSignal(),foley:t.foley,onDrop:(_id,hot)=>hang(hot)})
      function hang(hook:string){
        if(hook!=='hook'+trip.badge){t.voice('hangPack');return}
        t.finish('兔兔到园啦',group(unpacked(trip),'at-school'),'goClass',()=>{
          t.life.schoolTrip={...trip,stage:'school'}
          return true
        },classroom)
      }
      t.listen(hang)
    })
  })
}

function pickup(t:TownTable){
  t.backdrop(tourURL('lateGate'))
  chooseAdult(t,true,adult=>chooseStory(t,story=>{
    const mark=t.life.schoolTrip?.badge??0
    const bags=shuffle([0,1,2]).map(i=>touch('pack'+i,labels[i]+'书包',bag(i),'bag-choice')).join('')
    const target=touch('badge','把书包拖到自己的标记上',badge(mark),'badge-target')
    t.view('拿好自己的小书包，拖到标记上',group(bags),target,undefined,'pack'+mark)
    t.voice('getPack')
    bindDragToTargets({root:t.root,sourcesSelector:'.bag-choice',targetsSelector:'.badge-target',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>take(id)})
    function take(id:string){
      if(id!=='pack'+mark){t.voice('getPack');return}
      const waiting=group(avatarIcon(238)+'<div class="pickup-photo">'+cutout(adult)+'</div>','after-school')
      const contacts=shuffle(adults).map(who=>touch(who,caregivers[who],cutout(who))).join('')
      t.view('和老师一起找约好的家人',waiting,contacts,undefined,adult)
      t.voice('waitAdult')
      let tries=0
      t.listen(who=>{
        if(who!==adult){t.voice(++tries===1?'checkAgain':'showGrownUp');return}
    t.view('和老师挥挥手',family(adult),touch('wave','和老师说再见',shopArt('waveHand')),undefined,'wave')
        t.voice('sayBye')
        t.listen(next=>{
          if(next==='wave')chooseTransport(t,{...t.life.schoolTrip,stage:'inbound',adult,transport:'walk',story,badge:mark})
        })
      })
    }
    t.listen(id=>{if(/^pack[0-2]$/.test(id))take(id)})
  }))
}

function shareDay(t:TownTable){
  t.backdrop(toySceneURL('home'))
  const trip=t.life.schoolTrip
  const adult=trip?.adult??'mother'
  function tell(story:SchoolTrip['story']){
    t.view('把今天的故事讲给'+caregivers[adult]+'听',family(adult),touch('show','讲给家人听',storyImage(t,story)),undefined,'show')
    t.voice('showDay')
    t.listen(id=>{
      if(id!=='show')return
      const memory=group(cutout(adult)+'<div class="memory-frame">'+storyImage(t,story)+'</div>'+tutuPortrait()+(trip?.stage==='inbound'?unpacked(trip):''),'telling-story')
      t.view('给家人一个拥抱，把爱心拖过去',memory,touch('hug','抱一抱',cutout('heart')),undefined,'hug')
      t.voice('bigHug')
      bindDragToTargets({root:t.root,sourcesSelector:'[data-town="hug"]',targetsSelector:'[data-drop="family"]',
        signal:t.stepSignal(),foley:t.foley,onDrop:()=>hug()})
      function hug(){
        t.finish('和'+caregivers[adult]+'分享了'+schoolStories[story],memory,'happyDay',()=>{
          if(trip?.stage==='inbound')t.life.schoolTrip=null
          return true
        })
      }
      t.listen(action=>{if(action==='hug')hug()})
    })
  }
  if(trip?.stage!=='inbound'){chooseStory(t,tell);return}
  t.view('到家啦，把书包挂好',group(tutuPortrait()+touch('hang','挂好书包',bag(trip.badge),'bag-choice')),'',undefined,'hang')
  t.voice('homeAgain')
  t.listen(id=>{if(id==='hang')tell(trip.story)})
}

function resume(t:TownTable,trip:SchoolTrip,restart:()=>void){
  const inbound=trip.stage==='inbound',stop=inbound?doorstep:gate
  t.view(inbound?'和家人回家':'和家人去幼儿园',family(trip.adult),card('continue',stop.tile)+card('restart',['↶','重新选']),undefined,'continue')
  t.voice(inbound?'resumePickup':'resumeSchool')
  t.listen(id=>{
    if(id==='continue')t.travel(stop.place,stop.part,stop.play)
    if(id==='restart')restart()
  })
}

export function playOuting(t:TownTable,key:OutingGame){
  const trip=t.life.schoolTrip
  if(key==='schoolRun'){
    const begin=()=>{t.backdrop(toySceneURL('home'));chooseAdult(t,false,adult=>pack(t,adult))}
    return trip?.stage==='outbound'?resume(t,trip,begin):begin()
  }
  if(key==='schoolHello')return hello(t)
  if(key==='schoolPickup')return trip?.stage==='inbound'?resume(t,trip,()=>pickup(t)):pickup(t)
  if(key==='dayStory')return shareDay(t)
  visitClinic(t,key)
}

