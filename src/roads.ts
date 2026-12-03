import { streetCorners, type RoadEdits } from '../shared/neighborhood.mjs'
import { allPlaces, type Point, type Pins } from './state'
export const width = 1000, height = 610
type Edge = [number,number]
type Network = {nodes:Point[]; edges:Edge[]}
export const streetEdges: Edge[] = [
  [0,1],[1,2],[2,3],[3,4],[5,6],[6,7],[7,8],[8,9],[10,11],[11,12],[12,13],[13,14],
  [1,6],[6,11],[11,15],[18,2],[2,7],[7,12],[12,16],[19,3],[3,8],[8,13],[13,17]
]
export const distance = (left: Point, right: Point) => Math.hypot(left[0]-right[0], left[1]-right[1])
export const between = (start: Point, end: Point, ratio: number): Point => [start[0]+(end[0]-start[0])*ratio, start[1]+(end[1]-start[1])*ratio]
export function nearest(spot: Point, {nodes,edges}:Network) {
  let best = { point: nodes[0], edge: 0, gap: Infinity }
  edges.forEach(([first,last], index) => {
    const start = nodes[first], end = nodes[last], dx=end[0]-start[0], dy=end[1]-start[1]
    const portion = Math.max(0, Math.min(1, ((spot[0]-start[0])*dx+(spot[1]-start[1])*dy)/(dx*dx+dy*dy)))
    const point=between(start,end,portion), gap=distance(spot,point)
    if (gap < best.gap) best = { point, edge:index, gap }
  })
  return best
}
// Split each street at the front walks. Rendering, automatic trips and
// keyboard movement all use the same junctions, including shared entrances.
export function neighborhood(pins:Pins, edits:RoadEdits = {}) {
  const corners=streetCorners.map((point,i)=>edits[i] ?? point)
  const streets={nodes:corners,edges:streetEdges}
  const nodes=[...corners], edges:Edge[]=[], drives:Edge[]=[]
  const splits=streetEdges.map(([from,to])=>[from,to])
  function nodeAt(point:Point) {
    const found=nodes.findIndex(existing=>distance(point,existing)<0.001)
    if(found>=0)return found
    return nodes.push(point)-1
  }
  for(const id of allPlaces){
    const door=pins[id].point
    if(!door)continue
    const snap=nearest(door,streets), curb=nodeAt(snap.point), end=nodeAt(door)
    const segment=splits[snap.edge]
    if(!segment.includes(curb))segment.push(curb)
    if(curb!==end && !drives.some(([a,b])=>a===curb && b===end))drives.push([curb,end])
  }
  // A nearer door on the same front walk is a junction that the child can
  // continue past with the arrow keys.
  for(const [curb,end] of drives){
    const start=nodes[curb], far=nodes[end], length=distance(start,far)
    const stops=nodes.map((point,i)=>({i,along:distance(start,point),remaining:distance(far,point)}))
      .filter(p=>Math.abs(p.along+p.remaining-length)<1e-6)
      .sort((a,b)=>a.along-b.along)
    for(let i=1;i<stops.length;i++){
      const a=stops[i-1].i,b=stops[i].i
      if(!edges.some(([x,y])=>(x===a && y===b)||(x===b && y===a)))edges.push([a,b])
    }
  }
  splits.forEach((segment,i)=>{
    const origin=corners[streetEdges[i][0]]
    segment.sort((a,b)=>distance(origin,nodes[a])-distance(origin,nodes[b]))
    for(let j=1;j<segment.length;j++)edges.push([segment[j-1],segment[j]])
  })
  const walks=drives.map(([from,to])=>[nodes[from],nodes[to]])
  return {corners,walks,nodes,edges}
}
export function findPath(origin: Point, destination: Point, network:Network): Point[] {
  const {nodes,edges}=network
  const start=nearest(origin,network), end=nearest(destination,network)
  if (start.edge === end.edge) return [start.point,end.point]
  const all=[...nodes,start.point,end.point], source=nodes.length, target=source+1
  const pairs=[...edges,...edges[start.edge].map(index=>[source,index]),...edges[end.edge].map(index=>[target,index])]
  const costs=all.map(()=>Infinity), prev=all.map(()=>-1), pending=new Set(all.keys())
  costs[source]=0
  while (pending.size) {
    const current=[...pending].reduce((best,node)=>costs[node]<costs[best]?node:best)
    if (current === target || !Number.isFinite(costs[current])) break
    pending.delete(current)
    for (const [first,last] of pairs) {
      const next=first===current?last:last===current?first:-1
      if (!pending.has(next)) continue
      const cost=costs[current]+distance(all[current],all[next])
      if (cost<costs[next]) { costs[next]=cost; prev[next]=current }
    }
  }
  const path: Point[]=[]
  for (let node=target;node!==-1;node=prev[node]) path.unshift(all[node])
  return path
}
export function manualStep(pos: Point, dir: Point, length: number, network:Network): Point {
  const {nodes,edges}=network
  const snap=nearest(pos,network), pair=edges[snap.edge]
  const junction=pair.find(index=>distance(nodes[index],snap.point)<0.05)
  const options=junction===undefined ? pair : edges.filter(edge=>edge.includes(junction)).map(edge=>edge[0]===junction?edge[1]:edge[0])
  let best: Point | undefined, score=0.42
  for(const index of options) {
    const end=nodes[index], gap=distance(snap.point,end)
    if (gap<0.025) continue
    const dot=((end[0]-snap.point[0])*dir[0]+(end[1]-snap.point[1])*dir[1])/gap
    if (dot>score) { score=dot; best=end }
  }
  return best ? between(snap.point,best,Math.min(1,length/distance(snap.point,best))) : snap.point
}
export function travel(path: Point[], position: Point, budget: number, metric=distance): Point {
  let current=position
  while(path.length) {
    const gap=metric(current,path[0])
    if (gap>budget) return between(current,path[0],budget/gap)
    budget-=gap
    current=path.shift()!
  }
  return current
}
export const meters=(start: Point,end: Point)=>Math.hypot((end[0]-start[0])*111320*Math.cos((start[1]+end[1])*Math.PI/360),(end[1]-start[1])*111320)
