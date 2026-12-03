import type { Memories, Place } from './state'
import { pictureGames, type Tile } from './town-games'
import type { Cue } from './voice'
import { tileArt, materialArt, homeArt } from './picnic-art'

export function card(id:string,tile:Tile,disabled=false,count?:number){
  return '<button type="button" class="town-card" data-town="'+id+'" aria-label="'+tile[1]+'"'+(disabled?' disabled':'')+'><i aria-hidden="true">'+tileArt(tile[0])+'</i><b>'+tile[1]+'</b>'+(count===undefined?'':'<small>×'+count+'</small>')+'</button>'
}
export function object(icon:string,text=''){
  return '<div class="town-object"><i aria-hidden="true">'+tileArt(icon)+'</i>'+(text?'<strong>'+text+'</strong>':'')+'</div>'
}
export const craftSlots=[[22,28],[50,22],[78,28],[24,64],[50,65],[76,64]] as const
export function craftMaterial(key:keyof typeof pictureGames,index:number){
  return key==='pinchBuns'?homeArt((['rabbitBun','flowerBun','fishBun'] as const)[index]):tileArt(pictureGames[key].pieces[index][0])
}
export function craftPicture(key:keyof typeof pictureGames,picks:readonly number[],slots?:readonly number[]){
  const g=pictureGames[key]
  const base=key==='sandCastle'?materialArt('sandBase'):key==='arrangeFlowers'||key==='pickBouquet'?materialArt('vase'):key==='pinchBuns'?homeArt('steamer'):key==='orderFood'?materialArt('noodles'):g.icon
  return '<div class="crafted" data-craft="'+key+'" role="img" aria-label="'+g.label+'：'+picks.map(i=>g.pieces[i][1]).join('、')+'"><span class="craft-base" aria-hidden="true">'+base+'</span>'+
    picks.map((i,order)=>{
      const pos=slots?craftSlots[slots[order]]:undefined
      const position=pos?' style="left:'+pos[0]+'%;top:'+pos[1]+'%"':''
      return '<i aria-hidden="true" class="piece-'+order+'"'+position+'>'+craftMaterial(key,i)+'</i>'
    }).join('')+'</div>'
}
export type TownTable={
  life:Memories; place:Place; signal:AbortSignal; sound:()=>boolean; voice:(cue:Cue)=>void
  view:(hint:string,center:string,choices:string,progress?:number,suggest?:string)=>void
  listen:(run:(id:string)=>void)=>void
  finish:(title:string,center:string,cue:Cue,apply?:()=>boolean,next?:'dining'|'picnic')=>void
  travel:(place:Place,part:number)=>void
}
