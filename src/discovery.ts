import lines from './words.json'
import type { RoomAction } from './indoors'
import type { Place } from './state'
import type { Cue } from './voice'

type Postcard={room:number;activities:readonly [RoomAction,RoomAction]}
export const postcards:Record<Place,Postcard>={
  home:{room:0,activities:['blocks','read']},
  school:{room:0,activities:['draw','slide']},
  grand:{room:0,activities:['dumplings','waterFlowers']},
  mall:{room:0,activities:['skate','sundae']},
  market:{room:0,activities:['tomato','clawGame']},
  hospital:{room:1,activities:['ticket','heartbeat']},
  restaurant:{room:1,activities:['stretchNoodles','pinchBuns']},
  plaza:{room:0,activities:['pigeons','flyKite']},
  bisha:{room:0,activities:['findFlower','birdSong']},
  ersha:{room:0,activities:['brickPattern','stampPrint']},
  kidspark:{room:0,activities:['sandCastle','bubbles']},
  stadium:{room:0,activities:['sprint','shoot']},
  woods:{room:0,activities:['cacheNuts','forestSong']},
  botanic:{room:0,activities:['pollinate','lilyHop']},
  ocean:{room:0,activities:['reefSwim','jellySong']},
  museum:{room:0,activities:['fossil','pottery']},
  theater:{room:0,activities:['orchestra','puppetShow']},
  gallery:{room:0,activities:['landscape','mixPaint']},
}
export function isCue(value:string):value is Cue{return Object.hasOwn(lines,value)}
export const visitCue=(id:Place):Cue=>`visit-${id}`
export function roomPreview(id:Place,index:number):Cue {
  const cue='room-'+id+index
  return isCue(cue)?cue:visitCue(id)
}
export function activityPreview(key:RoomAction,id:Place):Cue {
  if(key==='cook')return id==='grand'?'try-cookGrand':'try-cookHome'
  if(key==='serve')return 'serveDish'
  const cue='try-'+key
  if(isCue(cue))return cue
  return isCue(key)?key:'pickPicture'
}
