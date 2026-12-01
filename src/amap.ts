import { avatarIcon, marker } from './art'
import { center, ids, validPoint, type Pins, type Place, type Point } from './state'
type Location = { getLng(): number; getLat(): number }
type Click = { lnglat: Location }
type Overlay = { setMap(map: LiveMap | null): void }
type Marker = Overlay & { on(event: string, callback: () => void): void; setPosition(point: Point): void }
type LiveMap = {
  on(event: string, callback: (evt: Click) => void): void; destroy(): void
  setZoomAndCenter(zoom: number, center: Point): void; setCenter(point: Point): void
  setCity(name: string): void
  setFitView(overlays: Overlay[], immediately?: boolean, padding?: number[], maxZoom?: number): void
  zoomIn(): void; zoomOut(): void; getBounds(): { contains(pos: Point): boolean }
}
type SearchResult = { poiList?: { pois?: {name: string; location?: Location; district?: string; adname?: string}[] }; info?: string }
type RouteResult = { routes?: {steps: {path: Location[]}[]}[]; info?: string }
type SDK = {
  Map: new (element: HTMLElement, options: object) => LiveMap
  Marker: new (options: object) => Marker; Pixel: new (left:number, top:number)=>object
  Polyline: new (options:object)=>Overlay
  PlaceSearch: new (options:object)=>{search(word:string,handler:(status:string,result: SearchResult|string)=>void):void}
  Walking: new ()=>{search(start:Point,end:Point,handler:(status:string,result: RouteResult|string)=>void):void}
}
declare global { interface Window { AMap?: SDK; _AMapSecurityConfig?: {serviceHost:string}; tutuMapReady?: ()=>void } }
let sdkLoading: Promise<SDK> | undefined
const configUrl = '/__local/map-config'
export async function configuredKey(): Promise<string | null> {
  const response=await fetch(configUrl,{cache:'no-store'})
  if (!response.ok) throw Error('地图暂时没有连上。')
  return (await response.json()).key || null
}
export async function loadSDK(key:string): Promise<SDK> {
  if (window.AMap?.PlaceSearch && window.AMap.Walking) return window.AMap
  if (!sdkLoading) sdkLoading=new Promise<SDK>((resolve,reject)=>{
    const script=document.createElement('script')
    const fail=()=>{ clearTimeout(timer); delete window.tutuMapReady; script.remove(); sdkLoading=undefined; reject(Error('高德地图暂时没有连上。')) }
    const timer=window.setTimeout(fail,15000)
    window._AMapSecurityConfig={serviceHost:location.origin+'/_AMapService'}
    window.tutuMapReady=()=>{ if(!window.AMap?.Walking || !window.AMap.PlaceSearch) return fail(); clearTimeout(timer); delete window.tutuMapReady; resolve(window.AMap) }
    script.async=true
    script.onerror=fail
    const params=new URLSearchParams({v:'2.0',key,plugin:'AMap.PlaceSearch,AMap.Walking',callback:'tutuMapReady'})
    script.src='https://webapi.amap.com/maps?'+params
    document.head.append(script)
  })
  return sdkLoading
}
const pointOf=(pos:Location):Point=>[pos.getLng(),pos.getLat()]
const detail=(data: {info?:string}|string)=>typeof data==='string' ? data : data.info || ''
function timed<T>(task:(ok:(value:T)=>void,fail:(value:Error)=>void)=>void) {
  return new Promise<T>((resolve,reject)=>{
    const timer=window.setTimeout(()=>reject(Error('地图服务超时，请重试。')),12000)
    task(value=>{clearTimeout(timer);resolve(value)},error=>{clearTimeout(timer);reject(error)})
  })
}
export class Street {
  private map: LiveMap
  readonly ready: Promise<void>
  private stopWaiting=()=>{}
  private pins: Marker[]=[]
  private actor?: Marker
  private line?: Overlay
  constructor(private sdk:SDK, element:HTMLElement, onPick:(pos:Point)=>void, private onPin:(id:Place)=>void, initial?:Point) {
    this.map=new sdk.Map(element,{viewMode:'2D',zoom:15,center:initial||center,keyboardEnable:false,rotateEnable:false,pitchEnable:false,resizeEnable:true})
    this.ready=new Promise((resolve,reject)=>{
      const timer=window.setTimeout(()=>reject(Error('底图暂时没有加载完成。')),15000)
      this.stopWaiting=()=>{clearTimeout(timer);resolve()}
      this.map.on('complete',this.stopWaiting)
    })
    this.map.on('click',event=>onPick(pointOf(event.lnglat)))
  }
  markers(pins:Pins,active:Place) {
    this.pins.forEach(pin=>pin.setMap(null))
    this.pins=[]
    for(const id of ids) if(pins[id].point) {
      const pin=new this.sdk.Marker({map:this.map,position:pins[id].point,zIndex:id===active?160:110,offset:new this.sdk.Pixel(-58,-51),bubble:false,content:'<svg style="display:block;overflow:visible" width="116" height="82" viewBox="-58 -51 116 82">'+marker(id,id===active,pins[id].confirmed)+'</svg>'})
      pin.on('click',()=>this.onPin(id))
      this.pins.push(pin)
    }
  }
  focus(point:Point) { this.map.setZoomAndCenter(16,point) }
  city(name:string) { this.map.setCity(name) }
  fit() { if(this.pins.length) this.map.setFitView(this.pins,true,[70,65,65,65],16); else this.map.setZoomAndCenter(15,center) }
  zoom(amount:number) { if(amount>0)this.map.zoomIn(); else this.map.zoomOut() }
  child(pos:Point|null) {
    if (!pos) { this.actor?.setMap(null); this.actor=undefined; return }
    if (!this.actor) this.actor=new this.sdk.Marker({map:this.map,position:pos,offset:new this.sdk.Pixel(-22,-56),content:avatarIcon(58),zIndex:210,bubble:true,clickable:false})
    else this.actor.setPosition(pos)
    if (!this.map.getBounds().contains(pos)) this.map.setCenter(pos)
  }
  trail(path:Point[]) {
    this.line?.setMap(null); this.line=undefined
    if(path.length>1) this.line=new this.sdk.Polyline({map:this.map,path,strokeColor:'#dd7951',strokeWeight:5,strokeOpacity:.83,zIndex:65})
  }
  search(word:string) {
    return timed<{name:string;detail:string;point:Point}[]>((ok,fail)=>new this.sdk.PlaceSearch({city:'全国',citylimit:false,pageSize:6,extensions:'base'}).search(word,(status,data)=>{
      if(status==='no_data')return ok([])
      if(status!=='complete'||typeof data==='string')return fail(Error('地点搜索失败：'+detail(data)))
      ok((data.poiList?.pois||[]).filter(poi=>poi.location && validPoint(pointOf(poi.location),'amap')).map(poi=>({name:poi.name,detail:poi.adname||poi.district||'',point:pointOf(poi.location!)})))
    }))
  }
  route(start:Point,end:Point) {
    return timed<Point[]>((ok,fail)=>new this.sdk.Walking().search(start,end,(status,data)=>{
      if(status!=='complete'||typeof data==='string')return fail(Error('没有可用步行路线。可调整入口，或和家人一起去。'))
      const points=(data.routes?.[0]?.steps||[]).flatMap(step=>(step.path||[]).map(pointOf)).filter(pos=>validPoint(pos,'amap'))
      if(points.length<2)return fail(Error('这两个入口之间没有可用步行路线。'))
      ok(points)
    }))
  }
  dispose() { this.stopWaiting();this.map.destroy() }
}
