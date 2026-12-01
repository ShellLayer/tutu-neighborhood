import type { Point } from './state'
export const width = 1000, height = 610
export const nodes: Point[] = [
  [0,125],[215,155],[495,125],[763,142],[1000,90],
  [0,326],[197,315],[476,294],[756,315],[1000,272],
  [0,512],[210,493],[477,487],[719,481],[1000,475],
  [234,610],[461,610],[701,610],[506,0],[790,0]
]
export const edges: [number, number][] = [
  [0,1],[1,2],[2,3],[3,4],[5,6],[6,7],[7,8],[8,9],[10,11],[11,12],[12,13],[13,14],
  [1,6],[6,11],[11,15],[18,2],[2,7],[7,12],[12,16],[19,3],[3,8],[8,13],[13,17]
]
export const distance = (left: Point, right: Point) => Math.hypot(left[0]-right[0], left[1]-right[1])
export const between = (start: Point, end: Point, ratio: number): Point => [start[0]+(end[0]-start[0])*ratio, start[1]+(end[1]-start[1])*ratio]
export function nearest(spot: Point) {
  let best = { point: nodes[0], edge: 0, gap: Infinity }
  edges.forEach(([first,last], index) => {
    const start = nodes[first], end = nodes[last], dx=end[0]-start[0], dy=end[1]-start[1]
    const portion = Math.max(0, Math.min(1, ((spot[0]-start[0])*dx+(spot[1]-start[1])*dy)/(dx*dx+dy*dy)))
    const point=between(start,end,portion), gap=distance(spot,point)
    if (gap < best.gap) best = { point, edge:index, gap }
  })
  return best
}
export function findPath(origin: Point, destination: Point): Point[] {
  const start=nearest(origin), end=nearest(destination)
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
export function manualStep(pos: Point, dir: Point, length: number): Point {
  const snap=nearest(pos), pair=edges[snap.edge]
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
