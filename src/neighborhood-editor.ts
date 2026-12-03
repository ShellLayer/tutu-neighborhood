import {junctions, limitJunction, streetCorners, type RoadEdits} from '../shared/neighborhood.mjs'
import {allPlaces, type Pins, type Place, type Point} from './state'

export type Target = {kind:'place'; id:Place} | {kind:'road'; id:number}
const same=(a:Point|null|undefined,b:Point|null|undefined)=>a?.[0]===b?.[0] && a?.[1]===b?.[1]

export class LayoutDraft {
  pins:Pins
  roads:RoadEdits
  tool:'place'|'road'='place'
  placing=false
  corner=junctions[4]
  constructor(private basePins:Pins,private baseRoads:RoadEdits={}) {
    this.pins=structuredClone(basePins)
    this.roads={...baseRoads}
  }
  // Keep edits from another tab for any location this parent hasn't moved.
  rebase(pins:Pins,roads:RoadEdits={}) {
    for(const id of allPlaces)if(same(this.pins[id].point,this.basePins[id].point))this.pins[id]={...pins[id]}
    for(const id of junctions)if(same(this.roads[id],this.baseRoads[id])){
      if(roads[id])this.roads[id]=roads[id]
      else delete this.roads[id]
    }
    this.basePins=structuredClone(pins);this.baseRoads={...roads}
  }
  position(target:Target) {
    return target.kind==='place'?this.pins[target.id].point:this.roads[target.id] ?? streetCorners[target.id]
  }
  move(target:Target,point:Point) {
    if(target.kind==='place'){
      this.pins[target.id]={...this.pins[target.id],point:[
        Math.round(Math.max(0,Math.min(1000,point[0]))),Math.round(Math.max(0,Math.min(610,point[1])))
      ]}
    }else{
      const bounded=limitJunction(target.id,point)
      if(!bounded)return
      if(same(bounded,streetCorners[target.id]))delete this.roads[target.id]
      else this.roads[target.id]=bounded
    }
  }
  handles(corners:Point[]) {
    if(this.tool!=='road')return ''
    return junctions.map((id,i)=>'<g class="junction" data-corner="'+id+'" aria-current="'+(this.corner===id)+'" transform="translate('+corners[id].join(' ')+')"><circle class="junction-hit" r="27"/><circle class="junction-dot" r="'+(this.corner===id?17:13)+'"/><text dy=".35em">'+(i+1)+'</text></g>').join('')
  }
}

// Use a stable hit surface so redrawing a house cannot detach the touch target
// partway through a gesture (some browsers then swallow the next tap).
export function bindLayout(svg:SVGSVGElement,draft:LayoutDraft,selected:()=>Target,select:(target:Target)=>void,paint:()=>void) {
  const surface=document.createElementNS('http://www.w3.org/2000/svg','rect')
  surface.setAttribute('width','1000');surface.setAttribute('height','610')
  surface.setAttribute('fill','transparent');surface.setAttribute('aria-hidden','true')
  surface.addEventListener('touchstart',ev=>ev.preventDefault(),{passive:false})
  svg.append(surface)
  let drag:{pointer:number; target:Target; origin:Point; start:Point; client:Point; original:Point; moved:boolean}|null=null
  function world(ev:PointerEvent):Point|null {
    const matrix=svg.getScreenCTM()
    if(!matrix)return null
    const at=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(matrix.inverse())
    if(!drag && (at.x<0 || at.x>1000 || at.y<0 || at.y>610))return null
    return [at.x,at.y]
  }
  function targetAt(ev:PointerEvent):Target|null {
    const selector=draft.tool==='road'?'[data-corner]':'[data-pin]'
    for(const el of document.elementsFromPoint(ev.clientX,ev.clientY)){
      const hit=el.closest<SVGElement>(selector)
      if(hit && svg.contains(hit))return draft.tool==='road'
        ? {kind:'road',id:Number(hit.dataset.corner)} : {kind:'place',id:hit.dataset.pin as Place}
    }
    return null
  }
  svg.addEventListener('pointerdown',ev=>{
    if(!ev.isPrimary || ev.button!==0 || drag)return
    const start=world(ev)
    if(!start)return
    const hit=targetAt(ev),current=selected()
    const target=draft.placing&&draft.tool==='place'&&hit?.id!==current.id?null:hit
    draft.placing=false
    const selection=target??selected()
    const origin=target?draft.position(target):start
    if(!origin)return
    surface.setPointerCapture(ev.pointerId)
    drag={pointer:ev.pointerId,target:selection,origin:[...origin],start,client:[ev.clientX,ev.clientY],original:[...(draft.position(selection)??start)],moved:false}
    if(target)select(target)
    else{drag.moved=true;draft.move(selection,start);paint()}
  })
  function move(ev:PointerEvent) {
    if(!drag || ev.pointerId!==drag.pointer)return
    if(Math.hypot(ev.clientX-drag.client[0],ev.clientY-drag.client[1])>4)drag.moved=true
    const at=world(ev)
    if(!drag.moved || !at)return
    draft.move(drag.target,[drag.origin[0]+at[0]-drag.start[0],drag.origin[1]+at[1]-drag.start[1]]);paint()
  }
  svg.addEventListener('pointermove',move)
  svg.addEventListener('pointerup',ev=>{if(!drag || drag.pointer!==ev.pointerId)return;move(ev);drag=null})
  svg.addEventListener('pointercancel',ev=>{
    if(!drag || drag.pointer!==ev.pointerId)return
    const {target,original}=drag
    drag=null;draft.move(target,original);paint()
  })
  svg.addEventListener('keydown',ev=>{
    const offsets:Record<string,Point>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
    const dir=offsets[ev.key],target=selected(),at=draft.position(target)
    if(!dir || !at)return
    ev.preventDefault()
    const step=ev.shiftKey?10:1
    draft.move(target,[at[0]+dir[0]*step,at[1]+dir[1]*step]);paint()
  })
}
