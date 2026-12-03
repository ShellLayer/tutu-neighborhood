import { familyFragment, parseFamilyFragment, readEntrances, type Entrances } from '../shared/entrances.mjs'
import { ids, outingIds, type Mode, type Pins } from './state'
import type { RoadEdits } from '../shared/neighborhood.mjs'
import { button } from './kid-ui'

export type { Entrances }
export type Household={manager:boolean;preset:Entrances|null}
const endpoint='/api/family-entrances'

export function confirmedEntrances(mode:Mode,pins:Pins,roads?:RoadEdits){
  const outings=mode==='demo'?Object.fromEntries(outingIds.map(id=>[id,pins[id].point])):undefined
  return ids.every(id=>pins[id].confirmed) ? readEntrances({mode,points:ids.map(id=>pins[id].point),roads,outings}) : null
}
function parseHousehold(data:{lan?:boolean;manager?:boolean;preset?:unknown}):Household|null{
  return data?.lan===true ? {manager:data.manager===true,preset:readEntrances(data.preset)} : null
}
export async function getHousehold():Promise<Household|null>{
  if(import.meta.env.MODE==='pages')return null
  try{
    const response=await fetch(endpoint,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(2500)})
    return response.ok?parseHousehold(await response.json()):null
  }catch{return null}
}
export async function updateHousehold(preset:Entrances|null):Promise<Household>{
  const response=await fetch(endpoint,preset?{
    method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(preset),
  }:{method:'DELETE'})
  const data=await response.json()
  const household=parseHousehold(data)
  if(!response.ok||!household)throw Error(data.error||'家庭入口没有保存。')
  return household
}
export function takeInvite():{preset:Entrances|null;invalid:boolean}{
  const hash=location.hash
  if(!hash.startsWith('#tutu-family='))return {preset:null,invalid:false}
  const preset=parseFamilyFragment(hash)
  history.replaceState(history.state,'',location.pathname+location.search)
  return {preset,invalid:!preset}
}
export function gameLink(preset:Entrances,lan:boolean) {
  const url=new URL(lan?(import.meta.env.VITE_PUBLIC_GAME_URL || 'https://shelllayer.github.io/tutu-neighborhood/') : location.href)
  url.hash=familyFragment(preset);url.search=''
  return url.href
}
export const mapName=(mode:Mode)=>mode==='amap'?'高德地图':'手绘街区'
export function sharingPanel(host:Household|null, current:Entrances|null, following:boolean){
  const disabled=current?'':'disabled'
  const lan=host?'<h3>同一局域网</h3><p>'+
    (host.preset?'主机已共享'+mapName(host.preset.mode)+'的五个入口。'+(following?'此浏览器正在沿用。':''): '主机尚未共享入口。')+'</p>'+
    '<div class="dialog-buttons">'+
    (host.preset&&!following?button('use-household','沿用主机入口','btn secondary'):'')+
    (host.manager?button('publish-household',host.preset?'更新主机共享':'开启主机共享','btn primary',disabled):'')+
    (host.manager&&host.preset?button('stop-household','停止共享','btn secondary'):'')+'</div>'+
    (host.manager?'<p>开启后，连接这台主机的新设备会自动获得这五个地点。</p>':''):''
  return '<div class="family-sharing">'+lan+'<h3>家庭试玩链接</h3><p>'+
    (current?'链接会带上已保存的家庭地图，请只发给家人。':'先在同一张地图上确认五个入口。')+'</p>'+
    button('make-family-link',host?'生成公网家庭链接':'生成家庭链接','btn secondary',disabled)+'</div>'
}
