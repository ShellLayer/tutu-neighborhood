import {readRoads} from './neighborhood.mjs'

export const placeIds = ['home','school','grand','mall','market']
export const outingSeeds = {hospital:[152,164],restaurant:[462,128],plaza:[799,164],bisha:[170,438],ersha:[493,430],kidspark:[814,445],
  stadium:[916,293],woods:[106,296],botanic:[632,151],ocean:[287,302],museum:[457,300],theater:[621,312],gallery:[916,140],supermarket:[547,552]}
export const outingIds = Object.keys(outingSeeds)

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
  if(value.outings!==undefined){
    if(value.mode!=='demo'||!value.outings||typeof value.outings!=='object'||Array.isArray(value.outings))return null
    const outings={}
    for(const [id,point] of Object.entries(value.outings)){
      if(!outingIds.includes(id)||!validPoint(point,'demo'))return null
      if(point.some((v,i)=>v!==outingSeeds[id][i]))outings[id]=[...point]
    }
    if(Object.keys(outings).length)preset.outings=outings
  }
  return preset
}

// Links add sections only when needed: street edits in v2, outing doors in v3.
export function familyFragment(entrances) {
  const preset=readEntrances(entrances)
  if(!preset)throw Error('家庭地图无效。')
  const path=preset.mode+'/'+preset.points.map(p=>p.join(',')).join('/')
  const corners=Object.entries(preset.roads||{}).map(([id,p])=>[id,...p].join(',')).join(';')
  if(preset.outings)return '#tutu-family=3/'+path+'/'+corners+'/'+Object.entries(preset.outings).map(([id,p])=>[id,...p].join(',')).join(';')
  return preset.roads ? '#tutu-family=2/'+path+'/'+corners : '#tutu-family=1/'+path
}

export function parseFamilyFragment(hash) {
  if (hash.length>800 || !/^#tutu-family=[123]\//.test(hash)) return null
  const [version,mode,...pairs] = hash.slice('#tutu-family='.length).split('/')
  let roads,outings
  if(version==='3'){
    if(mode!=='demo'||pairs.length!==7)return null
    outings={}
    for(const entry of pairs.pop().split(';')){
      const [id,x,y,...rest]=entry.split(',')
      if(rest.length||!outingIds.includes(id)||Object.hasOwn(outings,id)||!/^[-\d.e+]+,[-\d.e+]+$/i.test([x,y].join(',')))return null
      outings[id]=[Number(x),Number(y)]
    }
  }
  if(version!=='1'){
    if(mode!=='demo' || pairs.length!==6)return null
    roads={}
    const corners=pairs.pop()
    if(version==='2'&&!corners)return null
    for(const entry of corners?corners.split(';'):[]){
      if(!/^\d{1,2},\d{1,3},\d{1,3}$/.test(entry))return null
      const [id,x,y]=entry.split(',')
      if(Object.hasOwn(roads,id))return null
      roads[id]=[Number(x),Number(y)]
    }
  }
  if (pairs.some(s=>!/^[-\d.e+]+,[-\d.e+]+$/i.test(s))) return null
  return readEntrances({mode,points:pairs.map(pair=>pair.split(',').map(Number)),roads,outings})
}
