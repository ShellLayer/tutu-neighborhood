import { cutout } from './tour-art'
import type { FoleyKind } from './foley'
import type { BurstKind } from './tactile'
import type { Memories, Place } from './state'
import { pictureGames, type Tile, type TownKey } from './town-games'
import type { Cue } from './voice'
import { tileArt, materialArt, homeArt } from './picnic-art'

export function card(id:string,tile:Tile,disabled=false,count?:number){
  return '<button type="button" class="town-card" data-town="'+id+'" aria-label="'+tile[1]+'"'+(disabled?' disabled':'')+'><i aria-hidden="true">'+tileArt(tile[0],tile[2])+'</i><b>'+tile[1]+'</b>'+(count===undefined?'':'<small>×'+count+'</small>')+'</button>'
}
export function object(icon:string,text=''){
  return '<div class="town-object"><i aria-hidden="true">'+tileArt(icon)+'</i>'+(text?'<strong>'+text+'</strong>':'')+'</div>'
}
export const craftSlots=[[22,28],[50,22],[78,28],[24,64],[50,65],[76,64]] as const
const sceneLayouts:Partial<Record<keyof typeof pictureGames, readonly (readonly [number,number])[]>>={
  sandCastle:[[28,46],[50,40],[72,46],[34,72],[56,72],[78,68]],
  arrangeFlowers:[[38,36],[50,24],[62,36],[40,55],[60,55],[50,68]],
  pickBouquet:[[38,36],[50,24],[62,36],[40,55],[60,55],[50,68]],
  nightSky:[[24,28],[50,18],[76,28],[34,56],[60,48],[82,62]],
  reefArt:[[26,32],[50,22],[74,32],[32,64],[56,58],[78,72]],
  pondArt:[[26,32],[50,22],[74,32],[32,64],[56,58],[78,72]],
  paintGarden:[[26,32],[50,22],[74,32],[32,64],[56,58],[78,72]],
  woodPrint:[[26,32],[50,22],[74,32],[32,64],[56,58],[78,72]]
}
export const craftLayout=(key:keyof typeof pictureGames)=>sceneLayouts[key]??craftSlots
export const mixColors=['#ff963e','#9560ba','#59b877']
export function saveCreation(t:TownTable,game:keyof typeof pictureGames,pieces:Map<number,number>){
  const id=crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-')
  t.life.crafts.push({id,game,picks:[...pieces.values()],slots:[...pieces.keys()]})
  return true
}
export function craftMaterial(key:keyof typeof pictureGames,index:number){
  if(key==='braveSticker')return cutout(['heartStamp','cloudStamp','sunStamp'][index])
  if(key==='togetherBlocks')return cutout(['blueBlock','archBlock','roofBlock'][index])
  if(key==='mixPaint')return '<b style="color:'+mixColors[index]+'">✿</b>'
  return key==='pinchBuns'?homeArt((['rabbitBun','flowerBun','fishBun'] as const)[index]):tileArt(pictureGames[key].pieces[index][0],pictureGames[key].pieces[index][2])
}
export function craftPicture(key:keyof typeof pictureGames,picks:readonly number[],slots?:readonly number[]){
  const g=pictureGames[key]
  const bases:Partial<Record<keyof typeof pictureGames,string>>={
    braveSticker:cutout('courage'),togetherBlocks:'',mixPaint:'',pottery:tileArt('🏺'),trackMedal:tileArt('🏅'),nightSky:'',reefArt:'',woodPrint:'',paintGarden:'',pondArt:'',sandCastle:''
  }
  const base=bases[key]??(key==='arrangeFlowers'||key==='pickBouquet'?materialArt('vase'):key==='pinchBuns'?homeArt('steamer'):key==='orderFood'?materialArt('noodles'):g.icon)
  return '<div class="crafted" data-craft="'+key+'" role="img" aria-label="'+g.label+'：'+picks.map(i=>g.pieces[i][1]).join('、')+'"><span class="craft-base" aria-hidden="true">'+base+'</span>'+
    picks.map((i,order)=>{
      const pos=slots?craftLayout(key)[slots[order]]:undefined
      const position=pos?' style="left:'+pos[0]+'%;top:'+pos[1]+'%"':''
      return '<i aria-hidden="true" class="piece-'+order+'"'+position+'>'+craftMaterial(key,i)+'</i>'
    }).join('')+'</div>'
}
export type NextStop={place:Place;part:number;play?:TownKey;tile:Tile}
export type TownTable={
  life:Memories; place:Place; signal:AbortSignal; sound:()=>boolean; voice:(cue:Cue)=>void
  view:(hint:string,center:string,choices:string,progress?:number,suggest?:string)=>void
  listen:(run:(id:string)=>void)=>void
  finish:(title:string,center:string,cue:Cue,apply?:()=>boolean,next?:'dining'|'picnic'|NextStop)=>void
  travel:(place:Place,part:number,play?:TownKey)=>void
  backdrop:(src:string)=>void
  root:HTMLElement
  stage:HTMLElement
  stepSignal:()=>AbortSignal
  foley:(kind:FoleyKind)=>void
  burst:(clientX:number,clientY:number,kind?:BurstKind)=>void
}

export function touch(id:string,name:string,art:string,cls='',disabled=false){
  return '<button type="button" data-town="'+id+'" aria-label="'+name+'" class="touch-piece '+cls+'"'+(disabled?' disabled':'')+'>'+art+'</button>'
}

export function shuffle<T>(items:readonly T[]){
  const result=[...items]
  for(let i=result.length-1;i>0;i--){
    const other=Math.floor(Math.random()*(i+1))
    const value=result[i];result[i]=result[other];result[other]=value
  }
  return result
}
