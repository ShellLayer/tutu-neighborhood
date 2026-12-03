import {readRoads} from './neighborhood.mjs'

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
  const preset={mode:value.mode,points:value.points.map(([x,y])=>[x,y])}
  if(value.mode==='demo' && value.roads!==undefined){
    const roads=readRoads(value.roads)
    if(!roads)return null
    if(Object.keys(roads).length)preset.roads=roads
  }
  return preset
}

// Legacy links contain only doors. Version 2 adds the edited corners of the illustrated map.
export function familyFragment(entrances) {
  const preset=readEntrances(entrances)
  if(!preset)throw Error('家庭地图无效。')
  const path=preset.mode+'/'+preset.points.map(p=>p.join(',')).join('/')
  return preset.roads ? '#tutu-family=2/'+path+'/'+Object.entries(preset.roads).map(([id,p])=>[id,...p].join(',')).join(';') : '#tutu-family=1/'+path
}

export function parseFamilyFragment(hash) {
  if (hash.length>500 || !/^#tutu-family=[12]\//.test(hash)) return null
  const [version,mode,...pairs] = hash.slice('#tutu-family='.length).split('/')
  let roads
  if(version==='2'){
    if(mode!=='demo' || pairs.length!==6)return null
    roads={}
    for(const entry of pairs.pop().split(';')){
      if(!/^\d{1,2},\d{1,3},\d{1,3}$/.test(entry))return null
      const [id,x,y]=entry.split(',')
      if(Object.hasOwn(roads,id))return null
      roads[id]=[Number(x),Number(y)]
    }
  }
  if (pairs.some(s=>!/^[-\d.e+]+,[-\d.e+]+$/i.test(s))) return null
  return readEntrances({mode,points:pairs.map(pair=>pair.split(',').map(Number)),roads})
}
