export const placeIds:readonly ['home','school','grand','mall','market']
export type Entrances={mode:'demo'|'amap';points:[number,number][]}
export function validPoint(value:unknown,mode:Entrances['mode']):value is [number,number]
export function readEntrances(value:unknown):Entrances|null
export function familyFragment(entrances:Entrances):string
export function parseFamilyFragment(hash:string):Entrances|null
