import { breadNames, fruitNames, type Bread, type Lunch, type PicnicFruit } from './state'
import { itemArt, tileArt, toyArt } from './picnic-art'
import { card, type TownTable } from './town-table'
import { bindDragToTargets } from './gesture'
import { avatarIcon } from './art'

const fruits={berry:'🍓',orange:'🍊',grapes:'🍇'} as const
const drinks={water:'💧',milk:'🥛'} as const
const drinkNames={water:'水',milk:'牛奶'}
const breadSymbols={roll:'🥯',braid:'🥖',toast:'🍞'}
type Contents={bread:Bread;drink?:Lunch['drink'];fruit?:PicnicFruit}
function box(contents:Contents){
  return '<div class="open-bento" data-drop="box">'+itemArt('box')+'<i class="in-box loaf">'+itemArt(contents.bread)+'</i>'+
    (contents.fruit?'<i class="in-box fruit">'+itemArt(contents.fruit)+'</i>':'')+
    (contents.drink?'<i class="by-box">'+itemArt(contents.drink)+'</i>':'')+'</div>'
}
export function packBox(t:TownTable,bread:Bread,takeLoaf:()=>boolean){
  const filling:Contents={bread}
  let choosing:'drink'|'fruit'|'lid'='drink'
  function show(){
    const options=choosing==='drink'?card('with0',['💧','水壶'])+card('with1',['🥛','牛奶']):
      choosing==='fruit'?Object.entries(fruits).map(([id,icon])=>card(id,[icon,fruitNames[id as PicnicFruit]])).join(''):
      card('drink',['💧','换饮料'])+card('lid',['🍱','合上盒盖'])+card('fruit',['🍓','换水果'])
    t.view(choosing==='drink'?'给便当配一份饮料，拖进盒子':choosing==='fruit'?'选一样家里的水果，拖进盒子':'便当装好了吗？',box(filling),options,undefined,choosing==='lid'?'lid':undefined)
    t.voice(choosing==='drink'?'guideBreadDrink':choosing==='fruit'?'packFruit':'closeLunch')
    bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .town-card',targetsSelector:'[data-drop="box"]',
      signal:t.stepSignal(),foley:t.foley,onDrop:id=>pick(id)})
  }
  function pick(id:string){
    if(choosing==='drink'&&(id==='with0'||id==='with1')){
      filling.drink=id==='with0'?'water':'milk';choosing=filling.fruit?'lid':'fruit';show()
    }else if(choosing==='fruit'&&Object.hasOwn(fruits,id)){
      filling.fruit=id as PicnicFruit;choosing='lid';show()
    }else if(choosing==='lid'&&(id==='fruit'||id==='drink')){
      choosing=id;show()
    }else if(choosing==='lid'&&id==='lid'&&filling.fruit&&filling.drink){
      const lunch:Lunch={bread,drink:filling.drink,fruit:filling.fruit}
      t.finish('装好了'+breadNames[bread]+'、'+fruitNames[filling.fruit]+'和'+drinkNames[filling.drink],box(lunch),'lunchPacked',()=>{
        if(t.life.bag.lunchbox>=99||!takeLoaf())return false
        t.life.bag.lunchbox++;t.life.lunches.push(lunch);return true
      },'picnic')
    }
  }
  t.listen(pick)
  show()
}

const guests={bear:['🧸','小熊'],mom:['👩🏻','妈妈'],grandma:['👵🏻','奶奶']} as const
const face=(who:'tutu'|keyof typeof guests)=>who==='tutu'?avatarIcon(64):who==='bear'?toyArt('bear'):tileArt(guests[who][0])
export function parkPicnic(t:TownTable){
  if(!t.life.bag.lunchbox){
    t.view('回家装一盒野餐便当吧',itemArt('basket'),card('home',['🏠','回家装便当']))
    t.voice('guidePicnicHome');t.listen(id=>{if(id==='home')t.travel('home',3)});return
  }
  let shaded=false,guest:keyof typeof guests='bear',packed:Lunch,boxIndex=0
  type Portion='bread'|'fruit'|'drink'
  const plates=[new Set<Portion>(),new Set<Portion>()],tasted=new Set<number>(),cleared=new Set<number>()
  let selected:Portion|null=null,phase:'serve'|'eat'|'tidy'='serve'
  const portions=():Portion[]=>packed.fruit?['bread','fruit','drink']:['bread','drink']
  function table(){
    const ready=phase!=='serve',people=['兔兔',guests[guest][1]]
    const seats=plates.map((plate,i)=>{
      const disabled=phase==='serve'?(!selected||plate.has(selected)):phase==='eat'?tasted.has(i):cleared.has(i)
      const meal=cleared.has(i)?'':itemArt('plate')+(!tasted.has(i)&&plate.has('bread')?'<i class="plated bread">'+itemArt(packed.bread)+'</i>':'')+
        (!tasted.has(i)&&packed.fruit&&plate.has('fruit')?'<i class="plated fruit">'+itemArt(packed.fruit)+'</i>':'')+
        (plate.has('drink')?'<i class="plated drink'+(tasted.has(i)?' empty':'')+'">'+itemArt(packed.drink==='milk'?'glassMilk':'glassWater')+'</i>':'')
      return '<button type="button" class="guest-plate" data-town="plate'+i+'" data-drop="plate'+i+'" aria-label="'+people[i]+'的餐盘"'+(disabled?' disabled':'')+'><span class="guest-face">'+face(i===0?'tutu':guest)+'</span><span class="plate-food">'+meal+'</span>'+(tasted.has(i)&&!cleared.has(i)?'<span class="happy-heart">♥</span>':'')+'</button>'
    }).join('')
    const center='<div class="picnic-cloth'+(shaded?' in-shade':'')+'">'+seats+'</div>'
    const supply=portions().map(part=>{
      const symbol=part==='bread'?breadSymbols[packed.bread]:part==='fruit'?fruits[packed.fruit!]:drinks[packed.drink]
      const name=part==='bread'?breadNames[packed.bread]:part==='fruit'?fruitNames[packed.fruit!]:drinkNames[packed.drink]
      const left=plates.filter(plate=>!plate.has(part)).length
      return card(part,[symbol,name],!left,left).replace('class="town-card"','class="town-card'+(selected===part?' in-hand':'')+'" aria-pressed="'+(selected===part)+'"')
    }).join('')
    const target=phase==='serve'?(selected?'plate'+plates.findIndex(p=>!p.has(selected!)):portions().find(part=>plates.some(p=>!p.has(part)))):
      'plate'+(phase==='eat'?(tasted.has(0)?1:0):(cleared.has(0)?1:0))
    t.view(phase==='eat'?'一起尝一口':phase==='tidy'?'把餐具收进篮子':selected==='drink'?'把饮料拖到餐盘里':selected?'放到谁的盘子？':'从便当里拿一样，拖到餐盘',center,ready?'':supply,undefined,target)
    if(phase==='serve')bindDragToTargets({root:t.root,sourcesSelector:'.town-tray .town-card',targetsSelector:'.guest-plate',
      signal:t.stepSignal(),foley:t.foley,onDrop:(id,hot)=>place(id as Portion,Number(hot.slice(5)))})
  }
  function place(part:Portion,index:number){
    if(phase!=='serve'||!portions().includes(part)||plates[index].has(part))return
    selected=part
    plates[index].add(part)
    if(plates.every(p=>p.has(part)))selected=null
    if(plates.every(p=>p.size===portions().length)){phase='eat';t.voice('picnicTaste')}
    table()
  }
  function serve(id:string){
    if(phase==='serve'&&portions().includes(id as Portion)&&plates.some(p=>!p.has(id as Portion))){
      selected=id as Portion;table();if(selected==='drink')t.voice('picnicPour');return
    }
    if(id!=='plate0'&&id!=='plate1')return
    const i=id==='plate0'?0:1
    if(phase==='serve'){
      if(!selected||plates[i].has(selected))return
      plates[i].add(selected)
      if(plates.every(p=>p.has(selected!)))selected=null
      if(plates.every(p=>p.size===portions().length)){phase='eat';t.voice('picnicTaste')}
    }else if(phase==='eat'){
      tasted.add(i)
      if(tasted.size===2){phase='tidy';t.voice('picnicTidy')}
    }else{
      cleared.add(i)
      if(cleared.size===2){
        t.finish('和'+guests[guest][1]+'在'+(shaded?'树荫':'阳光')+'下分享了'+breadNames[packed.bread]+(packed.fruit?'、'+fruitNames[packed.fruit]:'')+'和'+drinkNames[packed.drink],
          '<div class="picnic-memory">'+face('tutu')+itemArt('basket')+face(guest)+'</div>','picnicDone',()=>{
            if(t.life.bag.lunchbox<=0)return false
            if(boxIndex<t.life.lunches.length)t.life.lunches.splice(boxIndex,1)
            t.life.bag.lunchbox--;return true
          });return
      }
    }
    table()
  }
  function chooseBox(){
    const count=Math.min(t.life.bag.lunchbox,t.life.lunches.length)
    const boxes=t.life.lunches.slice(0,count)
    if(t.life.bag.lunchbox>count)boxes.push({bread:'roll',drink:'water'})
    const buttons=boxes.map((lunch,i)=>'<button type="button" class="choose-bento" data-town="box'+i+'" aria-label="打开'+breadNames[lunch.bread]+'便当">'+box(lunch)+'</button>')
    let page=0
    function showBoxes(){
      t.view('打开想吃的那一盒','<div class="packed-boxes">'+buttons.slice(page*3,page*3+3).join('')+'</div>',
        (page?card('prev',['⬅️','上一组']):'')+((page+1)*3<buttons.length?card('more',['➡️','下一组']):''),undefined,'box'+(page*3))
    }
    showBoxes();t.voice('guidePicnicBox')
    t.listen(id=>{
      if(id==='prev'&&page>0){page--;showBoxes();return}
      if(id==='more'&&(page+1)*3<buttons.length){page++;showBoxes();return}
      if(!/^box\d+$/.test(id))return
      boxIndex=Number(id.slice(3));if(boxIndex>=buttons.length)return
      packed=t.life.lunches[boxIndex]??{bread:'roll',drink:'water'}
      t.listen(serve);table();t.voice('picnicServe')
    })
  }
  t.view('在哪里铺野餐垫？','<div class="picnic-spots">'+[['sun','☀️','阳光草地'],['shade','🌳','树荫草地']].map(([id,icon,name])=>
    '<button type="button" data-town="'+id+'" aria-label="'+name+'"><b>'+icon+'</b>'+itemArt('mat')+'</button>').join('')+'</div>','')
  t.voice('chooseSpot')
  t.listen(id=>{
    if(id!=='sun'&&id!=='shade')return
    shaded=id==='shade'
    t.view('和谁一起野餐？','<div class="picnic-cloth guest-choice'+(shaded?' in-shade':'')+'">'+face('tutu')+'</div>',
      Object.entries(guests).map(([key,tile])=>card(key,tile)).join(''))
    t.voice('picnicGuest');t.listen(key=>{if(Object.hasOwn(guests,key)){guest=key as keyof typeof guests;chooseBox()}})
  })
}
