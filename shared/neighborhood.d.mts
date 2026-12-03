type Point = [number,number]
export type RoadEdits = Partial<Record<number,Point>>
export const streetCorners:Point[]
export const junctions:number[]
export function limitJunction(id:number, point:Point):Point|null
export function readRoads(value?:unknown):RoadEdits|null
