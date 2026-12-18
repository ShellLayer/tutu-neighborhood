import type { Memories } from './state'
import { artForSymbol, cutout } from './tour-art'
import { sticker } from './stickers'

const objects=['roll','braid','toast','tomato','greens','berry','orange','grapes','water','milk','box','mat','plate','glassMilk','glassWater','basket'] as const
export type PicnicItem=typeof objects[number]
const foodSymbols:Record<string,PicnicItem>={'🥯':'roll','🥖':'braid','🍞':'toast','🍅':'tomato','🥬':'greens','🍓':'berry','🍊':'orange','🍇':'grapes','💧':'water','🥛':'milk','🍱':'box','🧺':'basket','🍽️':'plate'}
const toys=['bear','bunny','panda','duck','pinkPop','orangePop','greenPop','cone','pinkScoop','chocoScoop','vanillaScoop','cup','redFish','blueFish','yellowFish','skate'] as const
export type ToyItem=typeof toys[number]
const materials=['sandTower','sandGate','sandFlag','sandBase','brick','window','ivy','noodles','tulip','daisy','sunflower','vase','gear','leaf','blossom','sprout'] as const
const homeItems=['rabbitBun','flowerBun','fishBun','steamer','hands','soap','tap','towel','brush','tooth','pillow','quilt','can','soil','plant','flowers'] as const
type Material=typeof materials[number]
type HomeItem=typeof homeItems[number]
function frame(item:string,i:number,cls:string){
  return '<span aria-hidden="true" class="picnic-item '+cls+'" data-item-art="'+item+'" style="--item-x:'+(i%4*100/3)+'%;--item-y:'+(Math.floor(i/4)*100/3)+'%"></span>'
}
export const materialArt=(item:Material)=>frame(item,materials.indexOf(item),'craft-item')
export const homeArt=(item:HomeItem)=>frame(item,homeItems.indexOf(item),'home-item')
export function toyArt(item:ToyItem){
  return frame(item,toys.indexOf(item),'toy-item')
}
// The scale and the claw cabinet are SVG scenes. Crop the same atlas that the child sees in the shop.
export function spriteAt(item:PicnicItem|ToyItem,x:number,y:number,size:number){
  const food=(objects as readonly string[]).includes(item)
  const index=food?objects.indexOf(item as PicnicItem):toys.indexOf(item as ToyItem)
  return '<svg x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" viewBox="'+(index%4*100)+' '+(Math.floor(index/4)*100)+' 100 100" overflow="hidden" aria-hidden="true"><image href="'+import.meta.env.BASE_URL+'items/'+(food?'picnic':'toys')+'.webp" width="400" height="400"/></svg>'
}
export function itemArt(item:PicnicItem){
  return frame(item,objects.indexOf(item),'food-item')
}
const materialSymbols:Record<string,Material>={'🏯':'sandTower','🌉':'sandGate','🚩':'sandFlag','🧱':'brick','🪟':'window','🌿':'ivy','🍜':'noodles','🌷':'tulip','🌼':'daisy','🌻':'sunflower','⚙️':'gear','🍁':'leaf','🌸':'blossom','🌱':'sprout'}
const homeSymbols:Record<string,HomeItem>={'🧼':'soap','🪥':'brush','🦷':'tooth','🚿':'tap','🚰':'tap','👐🏻':'hands','🙌🏻':'hands','🤲':'hands','🪴':'soil'}
export function tileArt(symbol:string,art?:string){
  if(art)return cutout(art)
  const name=artForSymbol(symbol)
  if(name)return cutout(name)
  if(foodSymbols[symbol])return itemArt(foodSymbols[symbol])
  if(materialSymbols[symbol])return materialArt(materialSymbols[symbol])
  if(homeSymbols[symbol])return homeArt(homeSymbols[symbol])
  if(symbol==='🧸')return toyArt('bear')
  return symbol
}
export function carriedArt(id:string,life:Memories,size:number){
  let art:string
  if(id==='sundae'){
    const ice=life.iceCreams[0],scoops=ice?.scoops??['vanillaScoop']
    art='<i class="carry-base">'+toyArt(ice?.base??'cup')+'</i>'
    art+=scoops.map((scoop,i)=>'<i class="carry-top'+(scoops.length>1?' scoop-'+i:'')+(scoop==='mintScoop'?' mint':'')+'">'+
      toyArt(scoop==='mintScoop'?'vanillaScoop':scoop)+'</i>').join('')
    if(ice?.fruit)art+='<i class="carry-berry">'+(ice.fruit==='cherry'?cutout('cherry'):itemArt('berry'))+'</i>'
  }else if(id==='lollipop'){
    const candy=life.candies[0]
    art=toyArt(candy?.flavor??'pinkPop')+(candy?'<i class="carry-ribbon">'+['🎀','🌼','⭐'][candy.ribbon]+'</i>':'')
  }else if(id==='bunnyPlush'||id==='pandaPlush'||id==='bear')art=toyArt(id==='bunnyPlush'?'bunny':id==='pandaPlush'?'panda':'bear')
  else if(id==='fruitBasket')art=cutout('fruits')
  else if(id==='bun')art=itemArt(life.breads[0]??'roll')
  else if(id==='lunchbox'){
    const lunch=life.lunches[0]
    art=itemArt('box')+'<i class="carry-loaf">'+itemArt(lunch?.bread??'roll')+'</i>'+
      (lunch?.fruit?'<i class="carry-fruit">'+itemArt(lunch.fruit)+'</i>':'')+
      '<i class="carry-drink">'+itemArt(lunch?.drink??'water')+'</i>'
  }
  else if((objects as readonly string[]).includes(id))art=itemArt(id as PicnicItem)
  else return sticker(id,size)
  return '<span class="carried-art" aria-hidden="true" style="--size:'+size+'px">'+art+'</span>'
}
