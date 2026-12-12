import { placeIds, outingIds, outingSeeds, validPoint, type OutingId } from '../shared/entrances.mjs'
import { readRoads, type RoadEdits } from '../shared/neighborhood.mjs'
export { validPoint }
import { validBoard, validDrawing, type Drawing } from './creations'
import { blockPieces, instruments, extras, toyNames, type Round } from './pastimes'
import { isPortrait } from './portrait'
import { validCraft, type Craft } from './town-games'
export type Point = [number, number]
export type Mode = 'demo' | 'amap'
export const ids = placeIds
export type FamilyPlace = typeof ids[number]
export type Place = FamilyPlace | OutingId
export { outingIds }
export const allPlaces:readonly Place[] = [...ids,...outingIds]
export const places = {
  home: { name: '兔兔的家', small: '家', color: '#c46c49', tint: '#f9e7d8', seed: [195, 180], hint: '出发和回家的地方' },
  school: { name: '幼儿园', small: '幼儿园', color: '#b48332', tint: '#fbefd1', seed: [504, 126], hint: '画画、滑滑梯' },
  grand: { name: '爷爷奶奶家', small: '爷爷奶奶家', color: '#9476ac', tint: '#f0e7f5', seed: [760, 234], hint: '敲敲门，一起吃面' },
  mall: { name: '商场', small: '商场', color: '#4c8a9d', tint: '#e0eff1', seed: [708, 462], hint: '学轮滑、买点心' },
  market: { name: '菜市场', small: '菜市场', color: '#61864b', tint: '#e9f0d9', seed: [332, 427], hint: '逛菜摊，称番茄' },
  hospital:{name:'社区医院',small:'医院',color:'#518b89',tint:'#e2f2ee',seed:outingSeeds.hospital,hint:'陪小熊看医生'},
  restaurant:{name:'郑州小饭店',small:'饭店',color:'#ae6949',tint:'#fae6d8',seed:outingSeeds.restaurant,hint:'点餐、做烩面'},
  plaza:{name:'绿城广场',small:'绿城广场',color:'#668b60',tint:'#e7f1dd',seed:outingSeeds.plaza,hint:'喂鸽子、放风筝'},
  bisha:{name:'碧沙岗公园',small:'碧沙岗公园',color:'#ac647e',tint:'#f7e5ef',seed:outingSeeds.bisha,hint:'找海棠、听鸟鸣'},
  ersha:{name:'二砂公园',small:'二砂公园',color:'#a56750',tint:'#f2e3d5',seed:outingSeeds.ersha,hint:'看红砖、逛工坊'},
  kidspark:{name:'儿童公园',small:'儿童公园',color:'#6286a5',tint:'#e5eef6',seed:outingSeeds.kidspark,hint:'堆沙堡、走彩虹桥'},
  stadium:{name:'郑州奥体中心',small:'奥体中心',color:'#9f5940',tint:'#ffead6',seed:outingSeeds.stadium,hint:'奥体中心，来跑步、玩投篮吧。'},
  woods:{name:'郑州树木园',small:'树木园',color:'#5a8041',tint:'#e4eed2',seed:outingSeeds.woods,hint:'树木园里，帮小松鼠藏果子，听小鸟唱歌。'},
  botanic:{name:'郑州植物园',small:'植物园',color:'#a75c78',tint:'#fbe4e8',seed:outingSeeds.botanic,hint:'去植物园，和蜜蜂采花蜜，陪青蛙跳荷叶。'},
  ocean:{name:'郑州海洋馆',small:'海洋馆',color:'#287da3',tint:'#d9eff8',seed:outingSeeds.ocean,hint:'海洋馆里有海龟，还有会发光的水母。'},
  museum:{name:'郑州博物馆',small:'博物馆',color:'#936432',tint:'#f8e7cf',seed:outingSeeds.museum,hint:'去博物馆，拼化石，给陶罐画花纹。'},
  theater:{name:'郑州大剧院',small:'大剧院',color:'#9b4660',tint:'#f9e2e8',seed:outingSeeds.theater,hint:'大剧院里，听音乐，还能演木偶戏。'},
  supermarket:{name:'生活超市',small:'超市',color:'#28897b',tint:'#dcf1ea',seed:outingSeeds.supermarket,hint:'推小车、买东西、当收银员'},
  gallery:{name:'郑州美术馆',small:'美术馆',color:'#7664a0',tint:'#eee4fa',seed:outingSeeds.gallery,hint:'去美术馆，玩拼图，调出喜欢的颜色。'},
} satisfies Record<Place, { name: string; small: string; color: string; tint: string; seed: Point; hint: string }>
export type Pin = { point: Point | null; confirmed: boolean }
export type Pins = Record<Place, Pin>
export type ClawPrize = 'bunnyPlush' | 'pandaPlush' | 'lollipop'
export type Item = 'basket' | 'bear' | 'tomato' | 'greens' | 'drawing' | 'bun' | 'sundae' | 'fruitBasket' | 'lunchbox' | ClawPrize
export const itemNames: Record<Item, string> = { lunchbox:'面包便当', basket: '小菜篮', bear: '小熊', tomato: '番茄', greens: '青菜', drawing: '彩色画', bun: '小面包', sundae: '冰淇淋', fruitBasket: '水果篮', bunnyPlush:'小兔娃娃', pandaPlush:'熊猫娃娃', lollipop:'棒棒糖' }
export type Entry = { title: string; place: Place; when: number; sticker?: string }
export const breadNames = {roll:'圆面包',braid:'辫子面包',toast:'小吐司'} as const
export const dishNames = {tomato:'番茄面',greens:'青菜面',plain:'家常面',friedRice:'蛋炒饭',tomatoEgg:'番茄炒蛋'} as const
export type Dish = keyof typeof dishNames
export type Kitchen = 'home'|'grand'
const emptyKitchen=():Record<Dish,number>=>({tomato:0,greens:0,plain:0,friedRice:0,tomatoEgg:0})
export type Bread = keyof typeof breadNames
export const fruitNames={berry:'草莓',orange:'橘子',grapes:'葡萄'} as const
export type PicnicFruit=keyof typeof fruitNames
export type Lunch = {bread:Bread; drink:'water'|'milk';fruit?:PicnicFruit}
export type Scoop='pinkScoop'|'vanillaScoop'|'chocoScoop'|'mintScoop'
export type IceCream={base:'cup'|'cone';scoops:Scoop[];fruit?:'berry'|'cherry'}
export type Candy={flavor:'pinkPop'|'orangePop'|'greenPop';ribbon:number}
export const photoLimit = 6
export type Gift = {kind:'drawing'; art:Drawing|null} | {kind:'photo'; art:string}
export type Paper = {id:string; marks:Drawing}
export const caregivers={mother:'妈妈',father:'爸爸',grandma:'奶奶',grandpa:'爷爷'} as const
export type Caregiver=keyof typeof caregivers
export const schoolStories={draw:'画画',band:'小乐队',ball:'传皮球'} as const
export const schoolSupplies={water:'水壶',towel:'小毛巾',book:'绘本',lunch:'饭袋',bear:'小熊'} as const
export type SchoolSupply=keyof typeof schoolSupplies
export type SchoolTrip={
  stage:'outbound'|'school'|'inbound'
  adult:Caregiver
  transport:'walk'|'bus'
  story:keyof typeof schoolStories
  badge:number
  packed?:SchoolSupply[]
  spare?:'boots'|'schoolShoes'
}
export type ClinicCard={stage:'waiting'|'rest';patient:'tutu'|'bear';reason:'tissue'|'tummy'|'paw';badge:number}

function readTrip(v?:SchoolTrip):SchoolTrip|null {
  if(!v||!['outbound','school','inbound'].includes(v.stage)||typeof v.adult!=='string'||!Object.hasOwn(caregivers,v.adult)||
    !['walk','bus'].includes(v.transport)||typeof v.story!=='string'||!Object.hasOwn(schoolStories,v.story)||![0,1,2].includes(v.badge))return null
  const trip:SchoolTrip={stage:v.stage,adult:v.adult,transport:v.transport,story:v.story,badge:v.badge}
  if(Array.isArray(v.packed)&&v.packed.length===3&&new Set(v.packed).size===3&&
    v.packed.every(id=>typeof id==='string'&&Object.hasOwn(schoolSupplies,id)))trip.packed=[...v.packed]
  if(v.spare==='boots'||v.spare==='schoolShoes')trip.spare=v.spare
  return trip
}

function readClinic(v?:ClinicCard):ClinicCard|null {
  if(!v||!['waiting','rest'].includes(v.stage)||!['tutu','bear'].includes(v.patient)||
    !['tissue','tummy','paw'].includes(v.reason)||![0,1,2].includes(v.badge))return null
  return {stage:v.stage,patient:v.patient,reason:v.reason,badge:v.badge}
}

export type Memories = {
  schoolTrip:SchoolTrip|null
  clinic:ClinicCard|null
  crafts:Craft[]; lunches:Lunch[]; iceCreams:IceCream[]; candies:Candy[]
  kitchens:Record<Kitchen,Record<Dish,number>>
  bag:Record<Item,number>; diary:Entry[]; fridge:boolean; meal:string; tower:string[]; board:string[]|null
  drawings:Drawing[]; pinned:Drawing|null; album:Gift[]; papers:Paper[]; melody:string[]; fruitPlate:boolean
  held:'bear'|'basket'|null; breads:Bread[]; photos:string[]; fridgePhoto:string|null; skateStar:boolean
}
export type Save = { version: 1; last: Mode; maps: Record<Mode, Pins>; life: Memories; sound: boolean; followFamily?: boolean; demoRoads?:RoadEdits }
export const storageKey = 'tutu-neighborhood.atlas.1'
export const center: Point = [113.63, 34.751]
export function newPins(mode: Mode): Pins {
  return Object.fromEntries(allPlaces.map(id => [id, { point: mode === 'demo' ? [...places[id].seed] : null, confirmed: mode==='demo' && outingIds.some(outing=>outing===id) }])) as Pins
}
export function fresh(): Save {
  return {
    version:1, last:'demo', maps:{demo:newPins('demo'),amap:newPins('amap')}, sound:true,
    life:{
      schoolTrip:null,clinic:null,
      bag:{basket:0,bear:0,tomato:0,greens:0,drawing:0,bun:0,sundae:0,fruitBasket:0,bunnyPlush:0,pandaPlush:0,lollipop:0,lunchbox:0},
      kitchens:{home:emptyKitchen(),grand:emptyKitchen()},crafts:[],lunches:[],iceCreams:[],candies:[],
      diary:[], fridge:false, meal:'', tower:[], board:null, drawings:[], pinned:null, album:[], papers:[], melody:[], fruitPlate:false,
      held:null, breads:[], photos:[], fridgePhoto:null, skateStar:false
    }
  }
}
export function restore(raw: string | null): Save {
  const clean = fresh()
  if (!raw) return clean
  try {
    const saved = JSON.parse(raw)
    if (saved?.version !== 1) return clean
    for (const mode of ['amap', 'demo'] as const) for (const id of allPlaces) {
      const pin = saved.maps?.[mode]?.[id]
      if (validPoint(pin?.point, mode)) clean.maps[mode][id] = { point: pin.point, confirmed: pin.confirmed === true }
    }
    clean.life.schoolTrip=readTrip(saved.life?.schoolTrip)
    clean.life.clinic=readClinic(saved.life?.clinic)
    clean.last = saved.last === 'amap' ? 'amap' : 'demo'
    clean.demoRoads = readRoads(saved.demoRoads) ?? {}
    clean.sound = saved.sound !== false
    clean.followFamily = saved.followFamily === true
    if(Array.isArray(saved.life?.crafts))clean.life.crafts=saved.life.crafts.filter(validCraft)
    for (const house of ['home','grand'] as const) for (const dish of Object.keys(dishNames) as Dish[]){
      const count=saved.life?.kitchens?.[house]?.[dish]
      if(Number.isInteger(count)&&count>0)clean.life.kitchens[house][dish]=Math.min(99,count)
    }
    for (const item of Object.keys(itemNames) as Item[]) {
      const count = saved.life?.bag?.[item]
      if (Number.isInteger(count) && count > 0) clean.life.bag[item] = Math.min(99, count)
    }
    if(Array.isArray(saved.life?.iceCreams))clean.life.iceCreams=saved.life.iceCreams.filter((v:IceCream)=>v&&['cup','cone'].includes(v.base)&&
      Array.isArray(v.scoops)&&v.scoops.length>=1&&v.scoops.length<=2&&v.scoops.every(s=>['pinkScoop','vanillaScoop','chocoScoop','mintScoop'].includes(s))&&
      (!v.fruit||['berry','cherry'].includes(v.fruit))).slice(0,clean.life.bag.sundae)
    if(Array.isArray(saved.life?.candies))clean.life.candies=saved.life.candies.filter((v:Candy)=>v&&['pinkPop','orangePop','greenPop'].includes(v.flavor)&&
      Number.isInteger(v.ribbon)&&v.ribbon>=0&&v.ribbon<3).slice(0,clean.life.bag.lollipop)
    clean.life.fruitPlate = saved.life?.fruitPlate === true
    const held:unknown=saved.life?.held
    if ((held==='bear'||held==='basket') && clean.life.bag[held]) clean.life.held=held
    if (Array.isArray(saved.life?.breads)) clean.life.breads=saved.life.breads.filter((v:unknown)=>typeof v==='string' && Object.hasOwn(breadNames,v)).slice(0,clean.life.bag.bun)
    if(Array.isArray(saved.life?.lunches))clean.life.lunches=saved.life.lunches.filter((l:Lunch)=>l&&Object.hasOwn(breadNames,l.bread)&&(l.drink==='water'||l.drink==='milk')).slice(0,clean.life.bag.lunchbox).map((l:Lunch)=>
      l.fruit&&Object.hasOwn(fruitNames,l.fruit)?{bread:l.bread,drink:l.drink,fruit:l.fruit}:{bread:l.bread,drink:l.drink})
    if (Array.isArray(saved.life?.photos)) clean.life.photos=saved.life.photos.filter(isPortrait).slice(0,photoLimit)
    if (isPortrait(saved.life?.fridgePhoto)) clean.life.fridgePhoto=saved.life.fridgePhoto
    clean.life.fridge = saved.life?.fridge === true
    if(validBoard(saved.life?.board))clean.life.board=saved.life.board
    if(Array.isArray(saved.life?.drawings))clean.life.drawings=saved.life.drawings.slice(0,clean.life.bag.drawing).filter(validDrawing)
    if(clean.life.fridge && validDrawing(saved.life?.pinned))clean.life.pinned=saved.life.pinned
    if(Array.isArray(saved.life?.album)){
      clean.life.album=saved.life.album.filter((g:Gift)=>g && (g.kind==='photo' ? isPortrait(g.art) : g.kind==='drawing' && (g.art===null || validDrawing(g.art))))
    }else{
      if(clean.life.fridge)clean.life.album.push({kind:'drawing',art:clean.life.pinned})
      if(clean.life.fridgePhoto)clean.life.album.push({kind:'photo',art:clean.life.fridgePhoto})
    }
    if(Array.isArray(saved.life?.papers)){
      clean.life.papers=saved.life.papers.filter((p:Paper)=>p && typeof p.id==='string' && /^[a-z0-9-]{1,64}$/i.test(p.id) && validDrawing(p.marks))
    }
    clean.life.meal = ['番茄面', '青菜面', '家常面', '青菜饺子', '玉米饺子'].includes(saved.life?.meal) ? saved.life.meal : ''
    const validTrio = (value:unknown, allowed:string[]):value is string[] =>
      Array.isArray(value) && value.length===3 && value.every(entry=>allowed.includes(entry))
    if (validTrio(saved.life?.tower,blockPieces)) clean.life.tower=saved.life.tower
    if (validTrio(saved.life?.melody,instruments)) clean.life.melody=saved.life.melody
    if (Array.isArray(saved.life?.diary)) clean.life.diary = saved.life.diary.filter((entry: Entry) => entry && allPlaces.includes(entry.place) && typeof entry.title === 'string' && Number.isFinite(entry.when)).slice(-60)
    clean.life.skateStar = saved.life?.skateStar===true || clean.life.diary.some(entry=>entry.place==='mall' && (entry.sticker==='skated'||entry.sticker==='skateGame'))
  } catch { return clean }
  return clean
}
export const confirmed = (pins: Pins) => ids.filter(id => pins[id].confirmed && pins[id].point).length
export function choosePin(pins: Pins, id: Place, point: Point, mode: Mode) {
  if (validPoint(point, mode)) pins[id] = { point: [...point], confirmed: false }
}
export function acceptPin(pins: Pins, id: Place) {
  if (pins[id].point) pins[id].confirmed = true
}
export function note(life: Memories, place: Place, title: string, sticker?:string) {
  if (place==='mall' && (sticker==='skated'||sticker==='skateGame')) life.skateStar=true
  life.diary.push({ place, title, when: Date.now(), ...(sticker ? {sticker} : {}) })
  if (life.diary.length > 60) life.diary.shift()
}
type Activity = { label: string; run: (life: Memories) => string }
export const fullBagMessage='书包装满啦'
function take(item: Item, amount = 1) {
  return (life: Memories) => {
    if ((item === 'bear' || item === 'basket') && life.bag[item]) return '已经带上' + itemNames[item] + '啦。'
    if(life.bag[item]>=99)return fullBagMessage
    life.bag[item] = Math.min(99, life.bag[item] + amount)
    return '得到了' + itemNames[item] + '！'
  }
}
function noodles(item: 'tomato' | 'greens') {
  return (life: Memories) => {
    if (!life.bag[item]) return '篮子里还没有' + itemNames[item] + '，也可以直接陪爷爷摆筷子。'
    life.bag[item]--
    life.meal = itemNames[item] + '面'
    return '奶奶端来了热乎乎的' + life.meal + '！'
  }
}
export const activities: Record<string, Activity> = {
  iceBuy: {label:'买冰淇淋',run:take('sundae')}, lollipop:{label:'买棒棒糖',run:take('lollipop')},
  basket: { label: '提上小菜篮', run: take('basket') }, bear: { label: '抱起小熊', run: take('bear') },
  tomato: { label: '称一个番茄', run: take('tomato') }, greens: { label: '称一把青菜', run: take('greens') },
  fish: { label: '看小鱼游泳', run: () => '小鱼吐出三个泡泡，躲到了水草后面。' },
  slide: { label: '滑一次滑梯', run: () => '哧溜！兔兔从黄色滑梯上滑了下来。' },
  redMeal: { label: '把番茄递给奶奶', run: noodles('tomato') }, greenMeal: { label: '把青菜递给奶奶', run: noodles('greens') },
  plainMeal: { label:'一碗家常面', run:life=>{life.meal='家常面';return '奶奶端来了一碗家常面。'} },
  table: { label: '陪爷爷摆筷子', run: life => { life.meal ||= '家常面'; return '一人一双筷子，今天一起吃' + life.meal + '。' } },
  bun: { label: '买一个小面包', run: take('bun') }, skate: { label: '穿上轮滑鞋', run: () => '轮滑鞋穿好啦，跟着三个彩色路锥滑一圈吧！' }
}
export function doActivity(life: Memories, place: Place, key: string) {
  const activity = activities[key]
  if (!activity) return ''
  const missing = (key === 'redMeal' && !life.bag.tomato) || (key === 'greenMeal' && !life.bag.greens)
  const repeated = (key === 'basket' || key === 'bear') && life.bag[key] > 0
  const message = activity.run(life)
  if(message===fullBagMessage)return message
  if (key==='bear'||key==='basket') life.held=key
  if (!missing && !repeated && key !== 'skate') note(life, place, message, key)
  return message
}

export function finishRound(life:Memories,round:Round) {
  const {place,picks}=round
  if(picks.length!==3 || (place==='mall'&&life.bag.sundae>=99) || (place==='market'&&life.bag.fruitBasket>=99))return false
  let title:string
  switch(place){
    case 'school':
      life.melody=[...picks]; title='编了一首歌：'+picks.map(key=>toyNames[key]).join('、'); break
    case 'grand':
      life.meal=toyNames[picks[0]]+'饺子'; title='和爷爷奶奶包了'+life.meal; break
    case 'mall':
      life.bag.sundae++
      life.iceCreams.push({base:'cone',scoops:picks.slice(0,2).map(s=>s==='berryScoop'?'pinkScoop':s==='mintScoop'?'mintScoop':'vanillaScoop'),fruit:picks[2]==='cherry'?'cherry':'berry'})
      title='做好了'+toyNames[picks[2]]+'双球冰淇淋'; break
    case 'market':
      life.bag.fruitBasket=Math.min(99,life.bag.fruitBasket+1); title='挑了一篮'+picks.map(key=>toyNames[key]).join('、'); break
  }
  note(life,place,title,extras[place].key);return true
}

export function shareSnack(life:Memories,place:Place,item:string) {
  if(item==='sundae' && life.bag.sundae>0){
    life.bag.sundae--
    life.iceCreams.shift()
    note(life,place,place==='home'?'坐在家里吃了冰淇淋':'吃了冰淇淋','sundae')
    return 'eatIce' as const
  }
  if(item==='fruitBasket' && life.bag.fruitBasket>0){
    life.bag.fruitBasket--
    life.fruitPlate=true
    note(life,place,'把挑好的水果分给爷爷奶奶','fruitBasket')
    return 'shareFruit' as const
  }
}

export function winClawPrize(life:Memories,prize:ClawPrize){
  if(life.bag[prize]>=99)return false
  life.bag[prize]++;note(life,'market','从娃娃机抓到了'+itemNames[prize],prize);return true
}
