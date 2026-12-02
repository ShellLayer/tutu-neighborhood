export const placeIds = ['home','school','grand','mall','market']

export function validPoint(value, mode) {
  if (!Array.isArray(value) || value.length !== 2 || !value.every(Number.isFinite)) return false
  const [x,y] = value
  return mode === 'amap' ? Math.abs(x)<=180 && Math.abs(y)<=85
    : mode === 'demo' && x>=0 && x<=1000 && y>=0 && y<=610
}

export function readEntrances(value) {
  if (!value || !['demo','amap'].includes(value.mode) || !Array.isArray(value.points) ||
      value.points.length!==placeIds.length || !value.points.every(point=>validPoint(point,value.mode))) return null
  return {mode:value.mode,points:value.points.map(([x,y])=>[x,y])}
}

// Only these coordinates are shared. No service address, browser settings or game progress.
export function familyFragment(entrances) {
  return '#tutu-family=1/'+entrances.mode+'/'+entrances.points.map(p=>p.join(',')).join('/')
}

export function parseFamilyFragment(hash) {
  if (hash.length>500 || !hash.startsWith('#tutu-family=1/')) return null
  const [mode,...pairs] = hash.slice('#tutu-family=1/'.length).split('/')
  if (pairs.some(s=>!/^[-\d.e+]+,[-\d.e+]+$/i.test(s))) return null
  return readEntrances({mode,points:pairs.map(pair=>pair.split(',').map(Number))})
}
