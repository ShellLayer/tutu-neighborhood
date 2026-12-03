import type { Memories, Place } from './state'
import { pictureGames, type Tile } from './town-games'
import type { Cue } from './voice'

export function card(id:string,tile:Tile,disabled=false,count?:number){
  return '<button type="button" class="town-card" data-town="'+id+'" aria-label="'+tile[1]+'"'+(disabled?' disabled':'')+'><i aria-hidden="true">'+tile[0]+'</i><b>'+tile[1]+'</b>'+(count===undefined?'':'<small>×'+count+'</small>')+'</button>'
}
export function object(icon:string,text=''){
  return '<div class="town-object"><i aria-hidden="true">'+icon+'</i>'+(text?'<strong>'+text+'</strong>':'')+'</div>'
}
export function craftPicture(key:keyof typeof pictureGames,picks:readonly number[]){
  const g=pictureGames[key]
  return '<div class="crafted" data-craft="'+key+'" role="img" aria-label="'+g.label+'：'+picks.map(i=>g.pieces[i][1]).join('、')+'"><span aria-hidden="true">'+g.icon+'</span>'+
    picks.map((i,slot)=>'<i aria-hidden="true" class="piece-'+slot+'">'+g.pieces[i][0]+'</i>').join('')+'</div>'
}
export type TownTable={
  life:Memories; place:Place; signal:AbortSignal; sound:()=>boolean; voice:(cue:Cue)=>void
  view:(hint:string,center:string,choices:string,progress?:number,suggest?:string)=>void
  listen:(run:(id:string)=>void)=>void
  finish:(title:string,center:string,cue:Cue,apply?:()=>boolean,next?:'dining'|'picnic')=>void
  travel:(place:Place,part:number)=>void
}
