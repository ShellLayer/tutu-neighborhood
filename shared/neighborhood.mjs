export const streetCorners = [
  [0,125],[215,155],[495,125],[763,142],[1000,90],
  [0,326],[197,315],[476,294],[756,315],[1000,272],
  [0,512],[210,493],[477,487],[719,481],[1000,475],
  [234,610],[461,610],[701,610],[506,0],[790,0]
]
export const junctions = [1,2,3,6,7,8,11,12,13]

// Each corner stays within its own block, so neighboring streets cannot cross.
export function limitJunction(id, point) {
  if (!junctions.includes(id) || !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)) return null
  const [x,y] = streetCorners[id]
  return [Math.round(Math.max(x-90,Math.min(x+90,point[0]))), Math.round(Math.max(y-48,Math.min(y+48,point[1])))]
}

export function readRoads(value = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const roads = {}
  for (const [key,point] of Object.entries(value)) {
    const id = Number(key)
    const checked = limitJunction(id,point)
    if (String(id) !== key || !checked || checked[0] !== point[0] || checked[1] !== point[1]) return null
    if (point[0] !== streetCorners[id][0] || point[1] !== streetCorners[id][1]) roads[key] = checked
  }
  return roads
}
