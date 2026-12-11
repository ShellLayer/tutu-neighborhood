import type { RoadEdits } from './neighborhood.mjs'
export const placeIds:readonly ['home','school','grand','mall','market']
export type OutingId='hospital'|'restaurant'|'plaza'|'bisha'|'ersha'|'kidspark'|'stadium'|'woods'|'botanic'|'ocean'|'museum'|'theater'|'gallery'|'supermarket'
export const outingSeeds:Record<OutingId,[number,number]>
export const outingIds:readonly OutingId[]
export type Entrances={mode:'demo'|'amap';points:[number,number][];roads?:RoadEdits;outings?:Partial<Record<OutingId,[number,number]>>}
export function validPoint(value:unknown,mode:Entrances['mode']):value is [number,number]
export function readEntrances(value:unknown):Entrances|null
export function familyFragment(entrances:Entrances):string
export function parseFamilyFragment(hash:string):Entrances|null
