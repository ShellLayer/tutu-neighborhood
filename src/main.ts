import { confirmedEntrances, gameLink, getHousehold, mapName, sharingPanel, takeInvite, updateHousehold, type Entrances, type Household } from './family-sharing'
import './studio.css'
import { openProgress } from './progress-store'
import { fullBagMessage } from './state'
import { isStudio, openStudio } from './studio'
import './daily-play.css'
import { sheet } from './creations'
import { radio } from './home-radio'
import { openArcade } from './arcade'
import './style.css'
import './play.css'
import './interiors.css'
import './neighborhood.css'
import {junctions} from '../shared/neighborhood.mjs'
import {LayoutDraft, bindLayout, type Target} from './neighborhood-editor'
import { sticker } from './stickers'
import { desktopBoard, roomChoices, roomTabs, actionDock, button, destinationDock, playShell, toy, welcome } from './kid-ui'
import { installChildGuide } from './child-guide'
import { postcards, isCue, roomPreview, activityPreview } from './discovery'
import { replay, say, stopVoice, type Cue } from './voice'
import { shopArt } from './shop-art'
import { child, icon, mapArt, landmark, arrangeLandmarks, streetArtwork } from './art'
import { chooseToy, cueFor, extras, newRound, type Round } from './pastimes'
import { playTable } from './play-table'
import { playSong, stopSong, tapNote } from './music'
import { Street, loadSDK } from './amap'
import { coordinate, pickerUrl, showOfficialMap } from './official-map'
import { browserKey, currentService, customService, defaultService, normalizedService, storeService } from './map-service'
import { between, distance, findPath, manualStep, meters, nearest, neighborhood, travel } from './roads'
import { cheer, interiors, spotMatches, type RoomAction } from './indoors'
import { changeBack, outfitIsSaved, takeDeparture } from './travel-outfit'
import { preloadVisit, visitGame } from './visiting-games'
import { acceptPin, choosePin, confirmed, doActivity, finishRound, fresh, ids, allPlaces, outingIds, itemNames, note, places, winClawPrize, type Mode, type Place, type Point, type Item } from './state'
import { craftPicture } from './town-table'
import { pictureGames, isTownGame, type TownKey } from './town-games'
import { openTownPlay } from './town-play'
import { isHandsOn, type HandKey } from './hands-on'
import './town-play.css'
import './toy-scene.css'
import './discovery.css'
import { carriedArt } from './picnic-art'
import './picnic.css'
import './town-scenes.css'
import './tour.css'
import './everyday.css'
import './school-clinic.css'
import './tactile.css'
import './fat-bunny.css'
import './rest-prep.css'
import './storybook-polish.css'
import './motion.css'
import { withViewTransition } from './motion'
import { setAudioPan } from './audio-space'
import { tourURL } from './tour-art'
import type { RoomHandle } from './room'
import { openFatBunnyHub } from './fat-bunny'
import { isEyeFrozen, resumeEyeFreezeIfNeeded } from './eye-freeze'
import {loadFatBunny,type FatBunnyState} from './fat-bunny-store'
import {WORK_SITES,workSiteArt} from './work-sites'
import {configurePlaytime,hasParentPin,loadPlaytime,setParentPin,setPlaytimeLimit,verifyParentPin} from './parent-controls'
import {isPlaytimeBlocked,mountPlaytimeGuard} from './playtime-guard'
import {formatPlaytime} from '../shared/playtime.mjs'
import {playFoley} from './foley'
import {bindDragToTargets} from './gesture'
import {installInteractionMotion,popIn,pulse} from './motion'

const app=document.querySelector<HTMLElement>('#app')!, dialog=document.querySelector<HTMLDialogElement>('#dialog')!
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const safe=(value:unknown)=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!))
let household:Household|null=null, invite:Entrances|null=null
let save=fresh(), hasHistory=false
let draft:LayoutDraft|null=null, savingLayout=false
let streets=neighborhood(save.maps.demo)
let progress:Awaited<ReturnType<typeof openProgress>>
let mode:Mode=save.last, screen:'setup'|'world'|'room'='setup', active:Place=ids.find(id=>!save.maps[mode][id].confirmed)||'home'
let roomId:Place='home', station=-1,room:RoomHandle|undefined,street:Street|undefined, epoch=0, request=0
let roomPart=0, roomStart=446
let arrivalRoom:{place:Place;part:number;play?:TownKey}|null=null, fieldTripFrom:Place|null=null
const displayedPlaces=():readonly Place[]=>mode==='demo'?allPlaces:ids
let liveStatus='', busy=false, loadingStreet:Street|undefined, officialMap=false
let round:Round|null=null
let roundDrag:AbortController|undefined
let stopActivity:(()=>void)|undefined
let position:Point=[0,0], destination:Place|null=null, nearby:Place|null=null, arrived:Place|null=null, auto=false, route:Point[]=[], shownTrail:Point[]=[]
let realTrack:{points:Point[];cumulative:number[];progress:number}|null=null
let atlasScale=1, atlasObserver:ResizeObserver|undefined
let zoom=1, viewCenter:Point=[500,305], facingLeft=false, roomFeedback='', toastTimer=0
let panelMarkup=''
let searchResults:{name:string;detail:string;point:Point}[]=[], searchId=0, keyboardHint=false
let soundContext:AudioContext|undefined, cover=false, autoDoor:Place|null=null, rewardTimer=0
const mouse=matchMedia('(hover:hover) and (pointer:fine)')
const panToPointer=(event:PointerEvent)=>setAudioPan((event.clientX/Math.max(1,innerWidth))*2-1)
addEventListener('pointerdown',panToPointer,{passive:true})
addEventListener('pointermove',panToPointer,{passive:true})
const voice=(cue:Cue)=>say(mouse.matches&&cue==='world'?'mouseMap':mouse.matches&&cue==='paintStart'?'guideDesktopPaint':cue,save.sound)
const keys=new Set<string>()
const pins=()=>save.maps[mode]
window.addEventListener('tutu:wallet-change',()=>syncFatBunnyBadge(loadFatBunny()))
const guide=installChildGuide(app,dialog,{
  sound:()=>save.sound,
  available:()=>!document.hidden&&(dialog.open||cover||screen==='world'&&!auto&&!busy||screen==='room'&&!!room&&!room.moving()),
  suggest:suggestPicture, highlightSpot:key=>room?.highlight(key)
})
document.addEventListener('error',event=>{
  const picture=event.target
  if(picture instanceof HTMLImageElement&&picture.matches('.scene-thumbnail img'))picture.style.visibility='hidden'
},true)
desktopBoard.addEventListener('change',()=>{
  if(screen==='setup')return
  const tabs=app.querySelector('.room-menu')
  if(tabs)tabs.innerHTML=roomTabs(roomId,roomPart)
  if(screen==='world'&&mode==='demo')paintPins()
  renderPanel();guide.reset()
})
function suggestedRoom(){
  const {bag,kitchens,schoolTrip,clinic}=save.life
  if(roomId==='school'&&schoolTrip?.stage==='outbound')return {part:6,key:'schoolHello'}
  if(roomId==='home'&&schoolTrip?.stage==='inbound')return {part:6,key:'dayStory'}
  if(roomId==='hospital'&&clinic)return clinic.stage==='rest'?{part:3,key:'clinicRest'}:{part:2,key:'doctorVisit'}
  if(roomId==='home'||roomId==='grand'){
    if(Object.values(kitchens[roomId]).some(n=>n>0))return {part:roomId==='home'?4:1,key:'serve'}
    if(roomId==='grand'&&(bag.drawing||save.life.photos.length))return {part:1,key:'fridge'}
    if(bag.tomato||bag.greens)return {part:roomId==='home'?3:0,key:'cook'}
    if(bag.bun)return roomId==='home'?{part:3,key:'packLunch'}:{part:2,key:'shareBread'}
  }
  return null
}
function suggestPicture(scope:Element):Element|null{
  const find=(selector:string)=>scope.querySelector(selector)
  const next=suggestedRoom()
  if(dialog.open){
    if(find('.room-choices'))return (next&&find('[data-part="'+next.part+'"]'))||find('.room-choices button[aria-pressed=false]')
    if(find('.town-work'))return find('[data-suggest]:enabled')||find('.path-stop.lit')||find('[data-town=next]:enabled')||find('[data-town]:enabled')
    if(find('.studio-body'))return find('[data-suggest]:not(:disabled)')||find('[data-studio=pack]:enabled')||find('.picnic-guest:enabled')||find('.picnic-menu button:enabled')||find('.studio-body button[data-studio]:enabled')
    if(find('.fb-shell'))return find('.fb-shell [data-suggest]:not(:disabled)')||find('.fb-start-work:enabled')||find('.fb-sell-btn:enabled')||find('.fb-buy-btn:not(.locked-hint):enabled')||find('.fb-shop-front.open')||find('.fb-job-card')
    if(round)return (round.place==='market'&&round.picks.length<3&&find('[data-toy="'+round.targets[round.picks.length]+'"]'))||find('.table-actions button:enabled')
    if(find('.arc-controls'))return find('[data-arc=grab]:enabled')||find('[data-arc=again]:enabled')
    return null
  }
  if(cover)return find('[data-action=start]')
  if(screen==='world'){
    const {bag,photos,schoolTrip}=save.life
    const id=schoolTrip?.stage==='outbound'?'school':schoolTrip?.stage==='inbound'?'home':bag.lunchbox&&mode==='demo'?'plaza':bag.drawing||photos.length?'grand':bag.tomato||bag.greens||bag.bun?'home':'market'
    return find('[data-action=go][data-place="'+id+'"]:enabled')
  }
  if(next&&next.part!==roomPart)return find('.room-menu [data-part="'+next.part+'"]')||find('[data-action=rooms]')
  return (next&&find('[data-key="'+next.key+'"]:enabled'))||find('[data-action=play]:enabled')
}
function toast(text:string){el('toast').textContent=text;el('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>el('toast').classList.remove('visible'),3600)}
function bagTotal(){
  return Object.values(save.life.bag).reduce((sum,count)=>sum+(count>0?count:0),0)+save.life.photos.length
}
function syncBagBadge(){
  const btn=app.querySelector<HTMLButtonElement>('[data-action="bag"]')
  if(!btn)return
  const total=bagTotal()
  let pill=btn.querySelector<HTMLElement>('.tool-badge')
  if(!total){pill?.remove();return}
  if(!pill){pill=document.createElement('b');pill.className='tool-badge';pill.setAttribute('aria-hidden','true');btn.append(pill)}
  pill.textContent=total>9?'9+':String(total)
}
function persist(){syncBagBadge();return progress.save(save)}
function chime(up=false) {
  if(!save.sound)return
  try { soundContext ||= new AudioContext();void soundContext.resume().catch(()=>{}); const oscillator=soundContext.createOscillator(),gain=soundContext.createGain(),start=soundContext.currentTime;oscillator.type='sine';oscillator.frequency.setValueAtTime(up?523:440,start);oscillator.frequency.setValueAtTime(up?698:554,start+.08);gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.055,start+.015);gain.gain.exponentialRampToValueAtTime(.0001,start+.22);oscillator.connect(gain).connect(soundContext.destination);oscillator.start(start);oscillator.stop(start+.24) }catch{}
}
function pop(title:string,html:string){
  keys.clear();dialog.innerHTML='<div class="dialog-head"><div><h2>'+title+'</h2></div>'+button('close',icon('close'),'icon-btn','aria-label="关闭弹窗"')+'</div>'+html
  if(!dialog.open)dialog.showModal()
}
function dismissRound(){
  if(stopActivity){stopActivity();stopActivity=undefined;stopVoice()}
  if(!round)return
  round=null;stopSong();stopVoice()
  dialog.classList.remove('activity-dialog')
  dialog.removeAttribute('aria-label')
}
function close(){if(dialog.open){dismissRound();dialog.close()}}
dialog.addEventListener('cancel',dismissRound)
dialog.addEventListener('close',()=>{if(!dialog.open){dismissRound();void progress?.refresh();if(!isEyeFrozen()&&!document.hidden)resumeEyeShift()}})
dialog.addEventListener('click',event=>{if(event.target===dialog){const bounds=dialog.getBoundingClientRect();if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)close()}})
function header(){
  return '<header class="topbar"><div class="frame bar-inner"><div class="brand"><img src="'+import.meta.env.BASE_URL+'bunny.svg" width="42" height="42" alt=""><b>兔兔漫游记</b></div><div class="parent-label">'+icon('lock',15)+' 家长</div><div class="bar-tools">'+button('family',icon('lock',15)+'家长设置','quiet small','aria-label="家长设置"')+button('family-places','家庭入口','quiet small')+button('map-options','地图选项','quiet small')+button('help',icon('guide',18)+'帮助','quiet small')+'</div></div></header>'
}
function stageCard(childView=false){
  if(screen==='room')return '<div class="room-window" id="room-surface" data-part="'+roomPart+'"><div class="loading">'+sticker(roomId,66)+'</div></div>'
  const real=mode==='amap'
  return '<div class="map-window" id="map-window"><div id="map-surface">'+(real?'':mapArt())+(childView&&!real?workSiteArt():'')+'</div>'+
    (!childView?'<div class="map-tools">'+button('zoom-in',icon('plus',18),'','aria-label="放大地图"')+button('zoom-out',icon('minus',18),'','aria-label="缩小地图"')+button('fit',icon('focus',18),'','aria-label="查看全图"')+'</div>':'')+'</div>'
}
function parentPage(){
  const real=mode==='amap'
  const sources=real?button('demo','使用手绘街区','btn secondary compact'):'<div class="segmented layout-tabs" aria-label="调整地图">'+
    button('layout-places',icon('home',16)+'挪地点',draft?.tool==='place'?'selected':'','aria-pressed="'+(draft?.tool==='place')+'"')+
    button('layout-roads',icon('point',16)+'调道路',draft?.tool==='road'?'selected':'','aria-pressed="'+(draft?.tool==='road')+'"')+'</div>'
  return header()+'<div class="frame page setup-page"><section class="hero"><div><h1>'+(real?'大人先选地点':'布置兔兔的街区')+'</h1><p>'+(real?'点地图选入口，再逐个确认。':'家长可以挪动房子和路口，也可以直接使用眼前的布局。')+'</p></div></section><div class="layout"><article class="map-card card"><header class="map-heading"><div class="heading-title"><span class="square">'+icon('map',22)+'</span><div><h2>生活地图</h2><small>'+(real?'高德在线地图':'兔兔的手绘街区')+'</small></div></div>'+sources+'</header>'+
    (real?'<form id="search-form" class="search-line">'+icon('search',17)+'<input id="search-word" placeholder="城市、街道或地点" aria-label="搜索地图地点" maxlength="100"><button type="submit">找地点</button>'+button('city','去城市','','aria-label="移到所填城市"')+'</form><div id="search-results" class="results" role="status"></div>':'')+
    (real?'<form id="coordinate-form" class="coordinate-entry" hidden><a class="btn secondary" href="'+pickerUrl+'" target="_blank" rel="noopener noreferrer">去高德选点 ↗</a><label>粘贴高德复制的经纬度<input id="pin-coordinate" aria-label="高德经纬度" placeholder="经度,纬度" maxlength="350" autocomplete="off"></label><button class="btn primary" type="submit">预览入口</button><small id="coordinate-note" role="status"></small></form>':'')+
    stageCard()+'<div class="map-caption">'+icon('point',16)+'<span id="caption"></span></div></article><aside class="card side" id="side" aria-label="确认地点"></aside></div><footer class="page-footer">'+button('privacy',icon('lock',15)+'隐私与本机存档','text-btn')+'</footer></div>'
}
function mount(firstGame?:TownKey){
  guide.reset()
  atlasObserver?.disconnect();atlasObserver=undefined
  if(screen!=='room'||roomId!=='home')radio.stop()
  panelMarkup='';officialMap=false;epoch++;request++;searchId++;street?.dispose();street=undefined;loadingStreet?.dispose();loadingStreet=undefined;room?.destroy();room=undefined;keys.clear();busy=false;searchResults=[];clearTimeout(rewardTimer)
  if(cover&&screen==='setup'){app.innerHTML=welcome(save.sound);guide.point();return}
  if(screen==='setup' && mode==='demo')draft??=new LayoutDraft(save.maps.demo,save.demoRoads)
  app.innerHTML=screen==='setup'?parentPage():playShell(save.sound,screen==='room'?roomId:null,stageCard(true),roomPart,bagTotal())
  renderPanel()
  if(screen==='room'){void startRoom(epoch,firstGame);return}
  if(mode==='demo'){setupDemo();paintNeighborhood();paintActor();drawTrail()}
  else void startStreet(epoch)
}
function placeBadge(id:Place,size=26){return '<span class="place-icon" style="--ink:'+places[id].color+';--wash:'+places[id].tint+'">'+sticker(id,size)+'</span>'}
function setupPanel(){
  if(mode==='demo' && draft){
    const roads=draft.tool==='road', known=confirmed(save.maps.demo)===5
    const choices=roads?'<div class="corner-list">'+junctions.map((id,i)=>button('corner',''+(i+1),'corner-choice','data-corner="'+id+'" aria-label="选择路口'+(i+1)+'" aria-pressed="'+(draft!.corner===id)+'"')).join('')+'</div>':
      '<div class="places-list">'+displayedPlaces().map(id=>button('place',placeBadge(id,32)+'<b>'+places[id].name+'</b>','place-row '+(active===id?'current':''),'data-place="'+id+'" aria-label="设置'+places[id].name+'" aria-pressed="'+(active===id)+'"')).join('')+'</div>'
    return '<div class="progress-meta"><h2>'+(roads?'选一个路口':'街区地点')+'</h2>'+'</div>'+choices+'<div class="panel-actions">'+
      button('save-layout',icon('check',18)+(known?'保存地图':'用这张地图'),'btn primary',savingLayout?'disabled':'')+
      (known?button('cancel-layout','取消调整','btn secondary'):'')+'</div>'
  }
  const count=confirmed(pins()),current=pins()[active],available=mode==='demo'||!!street||officialMap,all=count===ids.length
  return '<div class="progress-meta"><h2>确认入口</h2><b>'+count+' / 5</b></div><div class="progress-track" aria-label="已确认 '+count+' 个地点">'+ids.map((_,index)=>'<i class="'+(index<count?'lit':'')+'"></i>').join('')+'</div><div class="places-list">'+ids.map(id=>{
    const selected=active===id,ok=pins()[id].confirmed
    return button('place',placeBadge(id,32)+'<span class="place-text"><strong>'+places[id].name+'</strong></span><span class="state-pill '+(ok?'ok':selected?'here':'')+'">'+(ok?icon('check',13)+'已确认':selected?'选点中':'待确认')+'</span>','place-row '+(selected?'current':''),'data-place="'+id+'" aria-pressed="'+selected+'" aria-label="设置'+places[id].name+'"')
  }).join('')+'</div><div class="panel-actions">'+(!all?button('confirm',icon('check',18)+'确认「'+places[active].small+'」的位置','btn primary',!available||!current.point?'disabled':''):'')+
    button('start',icon('shoe',19)+'出发','btn '+(all?'primary':'start-locked'),!all||!available?'disabled':'')+'</div>'
}
function renderPanel(){
  const side=document.getElementById('side');if(!side)return
  const available=mode==='demo'||!!street||officialMap,walking=auto||busy
  const offerRide=mode==='amap'&&!!destination&&!busy&&nearby!==destination&&(!realTrack||realTrack.cumulative.at(-1)!>700)
  const markup=screen==='setup'?setupPanel():screen==='room'?actionDock(roomId,roomPart,!!room):destinationDock(destination,offerRide,available?nearby:null,available,walking,displayedPlaces())
  if(panelMarkup!==markup){side.innerHTML=markup;panelMarkup=markup}
  const caption=screen==='setup'&&mode==='demo'&&draft?(draft.tool==='road'?'拖动圆点，或选路口后轻点附近的新位置。':'拖动房子，或选好地点后轻点地图。'):screen==='setup'?(officialMap?'正在设置'+places[active].name+'，从高德复制坐标后可预览、确认。':mode==='amap'&&!street?liveStatus||'载入高德地图':'正在设置：'+places[active].name):screen==='room'?roomFeedback:walking?'兔兔在路上':nearby?'到门口啦':'想去哪儿？'
  if(el('caption').textContent!==caption)el('caption').textContent=caption
}
function setupDemo(){
  const svg=document.querySelector<SVGSVGElement>('#atlas-svg')!
  atlasObserver=new ResizeObserver(()=>sizeMapSymbols(svg))
  atlasObserver.observe(svg)
  if(screen==='setup' && draft){
    svg.classList.add('editing');svg.setAttribute('tabindex','0')
    svg.setAttribute('aria-label','手绘街区编辑区，方向键微调选中的地点或路口')
    bindLayout(svg,draft,()=>draft!.tool==='road'?{kind:'road',id:draft!.corner}:{kind:'place',id:active},selectLayoutTarget,paintNeighborhood)
    updateView();return
  }
  svg.addEventListener('click',event=>{
    const hit=(event.target as Element).closest<SVGGElement>('[data-pin]')
    if(hit){pulse(hit);clickPin(hit.dataset.pin as Place);return}
    const matrix=svg.getScreenCTM();if(!matrix)return
    const worldPoint=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()),point:Point=[worldPoint.x,worldPoint.y]
    if(screen==='setup')pick(point)
    else if(screen==='world'){autoDoor=null;destination=null;arrived=null;route=findPath(position,point,streets);shownTrail=[...route];auto=true;drawTrail();renderPanel()}
  })
  updateView()
}
function updateView(){
  const svg=document.querySelector<SVGSVGElement>('#atlas-svg');if(!svg)return
  const width=1000/zoom,height=610/zoom
  const left=Math.max(0,Math.min(1000-width,viewCenter[0]-width/2)),top=Math.max(0,Math.min(610-height,viewCenter[1]-height/2))
  const view=[left,top,width,height].join(' ')
  if(svg.getAttribute('viewBox')!==view)svg.setAttribute('viewBox',view)
  sizeMapSymbols(svg)
}
function sizeMapSymbols(svg:SVGSVGElement){
  if(!svg.isConnected)return
  const scale=svg.getScreenCTM()?.a
  if(!scale)return
  svg.classList.toggle('small-atlas',scale<.85)
  if(Math.abs(atlasScale-scale)<.001)return
  atlasScale=scale
  paintPins()
  const figure=svg.querySelector('#map-child > g')
  if(figure)figure.setAttribute('transform',mapFigureTransform())
}
function mapFigureTransform(){
  const scale=Math.max(.55,.41/atlasScale)
  return 'scale('+scale+') translate(-35 -91)'
}
function selectLayoutTarget(target:Target){
  if(!draft)return
  if(target.kind==='road')draft.corner=target.id
  else active=target.id
  paintNeighborhood();renderPanel()
}
function paintNeighborhood(){
  const layouts=screen==='setup'?draft:null
  streets=neighborhood(layouts?.pins??save.maps.demo,layouts?.roads??save.demoRoads)
  const layer=document.getElementById('street-lines')
  if(!layer)return
  layer.innerHTML=streetArtwork(streets.corners,streets.walks)
  el('junction-handles').innerHTML=layouts?.handles(streets.corners)??''
  paintPins()
}
function paintPins(){
  if(street){street.markers(pins(),active);return}
  const layer=document.getElementById('map-pins');if(!layer)return
  const visible=screen==='setup' && draft?draft.pins:pins()
  const drawings=arrangeLandmarks(displayedPlaces().flatMap(id=>visible[id].point?[{id,point:visible[id].point!}]:[]),atlasScale)
  layer.innerHTML=[...displayedPlaces().filter(id=>id!==active),...displayedPlaces().filter(id=>id===active)].map(id=>{
    const point=visible[id].point
    const example=screen==='world'&&desktopBoard.matches?postcards[id].activities[0]:undefined
    return point?landmark(id,point,id===active,atlasScale,example,drawings.get(id)):''
  }).join('')
  // Lines lead to saved doors. Keep them behind nearby pictures and labels.
  const paths=document.createElementNS('http://www.w3.org/2000/svg','g')
  paths.setAttribute('pointer-events','none')
  for(const pin of layer.querySelectorAll('.map-landmark')){
    const marks=document.createElementNS('http://www.w3.org/2000/svg','g')
    marks.setAttribute('transform',pin.getAttribute('transform')!)
    marks.append(...pin.querySelectorAll(':scope > path, :scope > .doorstep'))
    paths.append(marks)
  }
  layer.prepend(paths)
  paintWorkSites()
}
function paintWorkSites(){
  const layer=document.getElementById('work-sites')
  const map=document.getElementById('map-window')
  const svg=document.querySelector<SVGSVGElement>('#atlas-svg')
  if(!layer||!map||!svg)return
  const mapBox=map.getBoundingClientRect()
  const ctm=svg.getScreenCTM()
  if(!ctm||mapBox.width<520){
    layer.hidden=true
    return
  }
  layer.hidden=false
  const size=36
  const margin=6
  const obstacles=[...svg.querySelectorAll('#map-pins .landmark-building, #map-pins .landmark-sign, #map-pins .landmark-example')].map(el=>{
    const r=el.getBoundingClientRect()
    return {left:r.left-mapBox.left-4,top:r.top-mapBox.top-4,right:r.right-mapBox.left+4,bottom:r.bottom-mapBox.top+4}
  })
  const hits=(x:number,y:number)=>obstacles.some(box=>x+size>box.left&&x<box.right&&y+size>box.top&&y<box.bottom)
  for(const site of WORK_SITES){
    const btn=layer.querySelector<HTMLButtonElement>('[data-work="'+site.id+'"]')
    if(!btn)continue
    const pt=new DOMPoint(site.point[0],site.point[1]).matrixTransform(ctm)
    const baseX=pt.x-mapBox.left-size/2
    const baseY=pt.y-mapBox.top-size/2
    let bestX=Math.max(margin,Math.min(mapBox.width-size-margin,baseX))
    let bestY=Math.max(margin,Math.min(mapBox.height-size-margin,baseY))
    if(hits(bestX,bestY)){
      let found=false
      for(let radius=18;radius<=110&&!found;radius+=18){
        for(let step=0;step<12;step++){
          const angle=(step*Math.PI)/6
          const cx=Math.max(margin,Math.min(mapBox.width-size-margin,baseX+Math.cos(angle)*radius))
          const cy=Math.max(margin,Math.min(mapBox.height-size-margin,baseY+Math.sin(angle)*radius))
          if(!hits(cx,cy)){bestX=cx;bestY=cy;found=true;break}
        }
      }
    }
    obstacles.push({left:bestX-4,top:bestY-4,right:bestX+size+4,bottom:bestY+size+4})
    btn.style.left=bestX.toFixed(1)+'px'
    btn.style.top=bestY.toFixed(1)+'px'
  }
}
function paintActor(){
  if(screen!=='world')return
  if(street){street.child(position,save.life.held);return}
  const layer=document.getElementById('map-child')
  if(!layer)return
  const trip=save.life.schoolTrip
  const onTrip=trip&&((trip.stage==='outbound'&&autoDoor==='school')||(trip.stage==='inbound'&&autoDoor==='home'))
  const partner=onTrip?(trip.transport==='bus'?'bus':trip.adult):''
  if(!layer.firstChild||layer.dataset.companion!==partner){
    layer.dataset.companion=partner
    const companion=partner==='bus'?'<image x="-56" y="19" width="76" height="76" href="'+tourURL('bus')+'"/>':
      partner?'<image x="-42" y="-59" width="61" height="152" href="'+tourURL('walk-'+partner)+'"/>':''
    layer.innerHTML='<g transform="'+mapFigureTransform()+'">'+child(save.life.held)+companion+'</g>'
  }
  layer.setAttribute('transform','translate('+position.join(' ')+') scale('+(facingLeft?-1:1)+' 1)')
  if(zoom>1){viewCenter=position;updateView()}
}
function drawTrail(){
  if(street){street.trail(shownTrail);return}
  const layer=document.getElementById('game-trail')
  if(!layer)return
  const pts=shownTrail.map(pos=>pos.join(',')).join(' ')
  const path=shownTrail.length?'M'+shownTrail.map(pos=>pos.join(' ')).join('L'):''
  layer.innerHTML=shownTrail.length?'<path d="'+path+'" fill="none" stroke="#fff9eb" stroke-width="8.5" opacity=".82" stroke-linecap="round" stroke-linejoin="round"/><polyline points="'+pts+'" fill="none" stroke="#d9754f" stroke-width="4.8" opacity=".92" stroke-linecap="round" stroke-dasharray="2 9"/>':''
}
function clickPin(id:Place){if(screen==='setup')selectPlace(id);else if(screen==='world')void go(id)}
function selectPlace(id:Place){
  active=id
  if(draft&&screen==='setup'&&mode==='demo')draft.placing=true
  const point=(mode==='demo' && draft?draft.pins:pins())[id].point
  if(officialMap){showOfficialMap(el('map-surface'),point);el<HTMLInputElement>('pin-coordinate').value=point?.join(',')||'';el('coordinate-note').textContent=''}
  else if(point){if(street)street.focus(point);else{viewCenter=point;updateView()}}
  paintPins();renderPanel()
}
function pick(point:Point){
  if(screen!=='setup')return
  save.last=mode;save.followFamily=false;choosePin(pins(),active,point,mode);persist();paintPins();renderPanel()
}
function emptyLive(text:string,allow=true){
  liveStatus=text
  if(screen==='world'){
    el('map-surface').innerHTML='<div class="map-empty">'+sticker(allow?'car':'home',72)+(allow?'<h3>地图歇一歇</h3>'+button('retry-live','再试试','btn primary compact')+button('family','找大人','text-btn center'):'<h3>打开地图…</h3>')+'</div>';renderPanel();return
  }
  el('map-surface').innerHTML='<div class="map-empty"><span class="big-icon">'+icon('map',35)+'</span><h3>高德生活地图</h3><p>'+safe(text)+'</p>'+(allow?button('map-settings','选择地图服务','btn primary compact')+button('retry-live','重新连接','text-btn')+button('demo','先玩手绘街区','text-btn center'):'')+'</div>'
  renderPanel()
}
function officialStreet(){
  officialMap=true
  const panel=el('coordinate-form'),search=el('search-form')
  if(panel){panel.hidden=false;el<HTMLInputElement>('pin-coordinate').value=pins()[active].point?.join(',')||''}
  if(search)search.hidden=true
  const tools=document.querySelector<HTMLElement>('.map-tools');if(tools)tools.hidden=true
  showOfficialMap(el('map-surface'),screen==='world'?position:pins()[active].point);renderPanel()
}
async function startStreet(version:number){
  try{
    emptyLive('正在打开地图…',false)
    const service=currentService(),key=await browserKey(service);if(version!==epoch)return
    if(!key){officialStreet();return}
    emptyLive('正在加载高德在线底图…',false)
    const sdk=await loadSDK(key,service);if(version!==epoch)return
    const surface=el('map-surface');surface.replaceChildren()
    const pending=new Street(sdk,surface,point=>{if(street)pick(point)},clickPin,screen==='world'?position:pins()[active].point||undefined)
    loadingStreet=pending;liveStatus='正在等待高德地图图块…';renderPanel()
    await pending.ready;if(version!==epoch)return
    street=pending;loadingStreet=undefined
    liveStatus='';paintPins();if(screen==='world')paintActor();else if(pins()[active].point)street.focus(pins()[active].point!)
    renderPanel()
  }catch{if(version!==epoch)return;loadingStreet?.dispose();loadingStreet=undefined;officialStreet()}
}
function resetMotion(){autoDoor=null;request++;busy=false;auto=false;route=[];shownTrail=[];realTrack=null;destination=null;keyboardHint=false}
function switchMode(next:Mode){
  close();if(screen!=='setup'){screen='setup';nearby=null;arrived=null}
  cover=false;draft=null
  if(mode===next){parents();return}
  save.followFamily=false;mode=next;save.last=next;active=ids.find(id=>!pins()[id].confirmed)||'home';zoom=1;viewCenter=[500,305];resetMotion();persist();mount()
}
document.addEventListener('submit',async event=>{
  if(!(event.target instanceof HTMLFormElement))return
  if(event.target.id==='coordinate-form'){
    event.preventDefault()
    const point=coordinate(el<HTMLInputElement>('pin-coordinate').value)
    if(!point){el('coordinate-note').textContent='请从高德复制完整的经度和纬度，例如 113.638000,34.750000。';return}
    pick(point);showOfficialMap(el('map-surface'),point);el('coordinate-note').textContent='现在可以确认「'+places[active].small+'」的位置。';return
  }
  if(event.target.id!=='search-form')return
  event.preventDefault();const word=el<HTMLInputElement>('search-word').value.trim()
  if(!street){toast('请先连接高德地图');return}if(!word)return
  const serial=++searchId, box=el('search-results');box.textContent='正在搜索…';searchResults=[]
  try {const results=await street.search(word);if(serial!==searchId)return;searchResults=results;box.innerHTML=results.length?results.map((result,index)=>button('result',icon('point',15)+'<span>'+safe(result.name)+'</span><small>'+safe(result.detail)+'</small>','result','data-index="'+index+'"')).join(''):'没有找到，也可以直接在地图上点选入口。'}
  catch(err){if(serial===searchId)box.textContent=err instanceof Error?err.message:'搜索失败'}
})
function entrance(id:Place) {return pins()[id].point!}
function updateNear(){
  const candidates=[...new Set([destination,arrived,...displayedPlaces()].filter((id):id is Place=>!!id))]
  const next=candidates.find(id=>mode==='demo'?distance(position,entrance(id))<17:meters(position,entrance(id))<23||(id===arrived))||null
  if(next!==nearby){nearby=next;renderPanel()}
}
function startGame(){
  if(screen!=='setup'||confirmed(pins())!==5||(!cover&&mode==='amap'&&!street&&!officialMap))return
  const time=loadPlaytime()
  if(time.minutes&&!time.startedAt&&!time.breakStartedAt)configurePlaytime(time.minutes)
  cover=false;resetMotion();active='home';arrived='home';nearby='home';position=[...entrance('home')];screen='world';zoom=1;mount();voice('world')
}
function buildTrack(points:Point[]) {
  const cumulative=[0];for(let index=1;index<points.length;index++)cumulative.push(cumulative[index-1]+meters(points[index-1],points[index]))
  return {points,cumulative,progress:0}
}
function indexOnTrack(track:NonNullable<typeof realTrack>,progress=track.progress){
  let low=1,high=track.points.length-1
  while(low<high){const mid=(low+high)>>1;if(track.cumulative[mid]<progress)low=mid+1;else high=mid}
  return low
}
function liveDirection(track:NonNullable<typeof realTrack>,dir:Point) {
  const total=track.cumulative.at(-1)!;let score=.32,sign=0
  for(const way of [-1,1]){
    const progress=Math.max(0,Math.min(total,track.progress+way*2))
    if(Math.abs(progress-track.progress)<.01)continue
    const end=indexOnTrack(track,progress),start=end-1,span=track.cumulative[end]-track.cumulative[start]
    const ahead=between(track.points[start],track.points[end],span?(progress-track.cumulative[start])/span:0)
    const dx=(ahead[0]-position[0])*Math.cos(position[1]*Math.PI/180),dy=position[1]-ahead[1],dot=(dx*dir[0]+dy*dir[1])/(Math.hypot(dx,dy)||1)
    if(dot>score){sign=way;score=dot}
  }
  return sign
}
function moveTrack(amount:number){
  if(!realTrack)return
  const track=realTrack,last=track.cumulative.at(-1)!;track.progress=Math.max(0,Math.min(last,track.progress+amount))
  const index=indexOnTrack(track),span=track.cumulative[index]-track.cumulative[index-1]
  position=between(track.points[index-1],track.points[index],span?(track.progress-track.cumulative[index-1])/span:0)
  if(track.progress>=last-.01){if(auto||arrived!==destination){auto=false;arrived=destination;renderPanel()}}else arrived=null
}
async function go(id:Place){
  if(screen!=='world'||(mode==='amap'&&!street&&!officialMap))return
  if(autoDoor===id && (auto || busy))return
  if(arrivalRoom?.place!==id)arrivalRoom=null
  autoDoor=id
  const serial=++request;active=id;destination=id;arrived=null;auto=false;busy=false;route=[];shownTrail=[];realTrack=null;drawTrail();paintPins();updateNear()
  if(nearby===id && (mode!=='demo' || distance(position,entrance(id))<1)){enter();return}
  voice('walk')
  if(mode==='demo'){
    route=findPath(position,entrance(id),streets);shownTrail=[...route];auto=true;drawTrail();renderPanel();return
  }
  if(officialMap){showOfficialMap(el('map-surface'),entrance(id));voice('ride');renderPanel();return}
  if(!street){renderPanel();return}
  busy=true;renderPanel()
  try{
    const points=await street.route(position,entrance(id));if(serial!==request)return
    if(meters(points[0],position)>110||meters(points.at(-1)!,entrance(id))>110)throw Error('步行路线离入口有些远，可调整入口或和家人一起去。')
    realTrack=buildTrack(points);position=points[0];shownTrail=points;auto=autoDoor===id;drawTrail()
  }catch{if(serial===request){toast('坐车去吧');voice('ride')}}
  finally{if(serial===request){busy=false;renderPanel()}}
}
function enter(){
  if(screen!=='world'||!nearby)return
  roomId=nearby
  const trip=save.life.schoolTrip
  let arrival=arrivalRoom?.place===roomId?arrivalRoom:null
  if(!arrival&&roomId==='school'&&trip?.stage==='outbound')arrival={place:'school',part:6,play:'schoolHello'}
  if(!arrival&&roomId==='home'&&trip?.stage==='inbound')arrival={place:'home',part:6,play:'dayStory'}
  roomPart=arrival?.part??0
  arrivalRoom=null;roomStart=446;screen='room';station=-1;roomFeedback='';resetMotion()
  withViewTransition(()=>mount(arrival?.play))
  if(arrival?.play)return
  voice(roomPart===0&&roomId==='home'&&save.life.bag.sundae?'homeSnack':roomPart===0&&roomId==='grand'&&save.life.bag.fruitBasket?'grandSnack':interiorCue())
}
function interiorCue():Cue {
  const cue=roomId+roomPart
  return isCue(cue)?cue:roomPreview(roomId,roomPart)
}
function switchRoom(next:number,firstGame?:TownKey) {
  if (screen!=='room'||roomPart===next||dialog.open||!Number.isInteger(next)||!interiors[roomId][next]) return
  roomStart=next>roomPart?135:765;roomPart=next;station=-1;roomFeedback=''
  withViewTransition(()=>mount(firstGame));if(!firstGame)voice(interiorCue())
}
function reward(cue:Cue,art:string=cue){
  roomFeedback=cheer[cue]||''
  const spot=document.getElementById('reward')
  if(spot){
    clearTimeout(rewardTimer);spot.classList.remove('show')
    spot.innerHTML=sticker(art,45)+'<b>'+roomFeedback+'</b>'
    void spot.offsetWidth;spot.classList.add('show')
    rewardTimer=window.setTimeout(()=>spot.classList.remove('show'),2100)
  }
  voice(cue);renderPanel()
}
async function startRoom(version:number,firstGame?:TownKey){
  try{
    const {openRoom}=await import('./room');if(version!==epoch)return
    const surface=el('room-surface');surface.replaceChildren()
    const opened=await openRoom(surface,roomId,roomPart,roomStart,save.life,{
      dir:direction,paused:()=>dialog.open||document.hidden||isEyeFrozen()||isPlaytimeBlocked(),near:index=>{if(version===epoch)station=index},
      inspect:key=>{if(version===epoch)guide.scene(key)},
      cross:step=>{if(version===epoch)switchRoom(roomPart+step)},
      choose:key=>{if(version===epoch)play(key)},finished:()=>{if(version===epoch){note(save.life,'mall','滑过了三只路锥！','skated');persist();reward('skated')}}
    })
    if(version!==epoch){opened.destroy();return}
    room=opened;renderPanel()
    if(roomId==='home'&&roomPart===1)preloadVisit('wardrobe',save.sound)
    else if(roomId==='school'&&roomPart===0)preloadVisit('poetry',save.sound)
    if(firstGame&&!dialog.open)play(firstGame)
  }catch{if(version===epoch)el('room-surface').innerHTML='<div class="map-empty">'+sticker('home',65)+button('retry-room','再开门','btn primary compact')+'</div>'}
}
function leaveRoom(){
  if(screen!=='room')return
  const door=fieldTripFrom??roomId;fieldTripFrom=null
  screen='world';active=door;position=[...entrance(door)];nearby=door;arrived=door;resetMotion();withViewTransition(()=>mount());voice('world')
}
function travelTo(target:Place,part:number,firstGame?:TownKey){
  close()
  if(roomId===target){
    if(roomPart===part&&firstGame)play(firstGame)
    else switchRoom(part,firstGame)
    return
  }
  if(mode==='amap'&&!ids.some(id=>id===target)){
    fieldTripFrom??=roomId;roomId=target;roomPart=part;roomStart=446;station=-1;mount(firstGame);if(!firstGame)voice(interiorCue());return
  }
  leaveRoom()
  arrivalRoom={place:target,part,play:firstGame};void go(target)
}
function play(choice:RoomAction, hurry=false){
  if(!room||screen!=='room')return
  let key=choice
  if(key==='meal'){
    const bag=save.life.bag
    if(bag.tomato&&bag.greens){
      voice('meal');pop('吃哪碗？','<div class="toy-row">'+toy('flavor','tomato','番茄面','data-key="redMeal"')+toy('flavor','greens','青菜面','data-key="greenMeal"')+'</div>');return
    }
    key=bag.tomato?'redMeal':bag.greens?'greenMeal':'plainMeal'
  }
  const index=interiors[roomId][roomPart].choices.findIndex(spot=>spotMatches(spot,key)),version=epoch
  if(index<0)return
  room.visit(index,()=>{if(version===epoch)act(key)},hurry)
}
function showRound(hint=false) {
  if(!round)return
  const previous=document.activeElement instanceof HTMLButtonElement?document.activeElement.dataset.toy:undefined
  roundDrag?.abort()
  dialog.classList.add('activity-dialog')
  dialog.setAttribute('aria-label',extras[round.place].label)
  dialog.innerHTML=playTable(round,save.life.melody,hint)
  if(!dialog.open)dialog.showModal()
  roundDrag=new AbortController()
  bindDragToTargets({root:dialog,sourcesSelector:'[data-toy]',targetsSelector:'.table-picture',idAttribute:'toy',
    signal:roundDrag.signal,foley:playFoley,onDrop:id=>pickToy(id)})
  const buttons=dialog.querySelectorAll<HTMLButtonElement>('[data-toy],.table-cta')
  const focus=[...buttons].find(button=>button.dataset.toy===previous)||buttons[0]
  focus?.focus({preventScroll:true})
  if(round.picks.length===3)popIn(dialog.querySelector('.table-picture')??dialog,.96)
}
function startRound(place:Round['place']) {
  stopSong();keys.clear()
  round=newRound(place)
  showRound();voice(cueFor(round))
}
function pickToy(key:string) {
  if(!round||!dialog.open)return
  const before=cueFor(round),result=chooseToy(round,key)
  if(result==='ignore')return
  if(result==='miss'){showRound(true);voice(before);return}
  if(round.place==='school'&&save.sound){stopSong();stopVoice();tapNote(key)}
  if(result==='done'){
    if(!finishRound(save.life,round)){close();reward('inventoryFull','bag');return}
    persist()
    if(round.place==='grand')void room?.refresh()
  }
  showRound()
  const after=cueFor(round)
  if(result==='done'&&round.place==='school'&&save.sound)playSong(save.life.melody,450)
  else if(after!==before)voice(after)
}
const bagGames={
  lunchbox:'parkLunch',bun:'jamToast',basket:'basketGame',bear:'teaParty',bunnyPlush:'teaParty',pandaPlush:'teaParty',
  tomato:'washVeg',greens:'washVeg',lollipop:'snackTime',fruitBasket:'shareFruit',sundae:'eatIce'
} as const satisfies Partial<Record<Item,TownKey|HandKey>>
function openTableGame(key:TownKey|HandKey,item?:Item){
  if((key==='iceBuy'&&save.life.bag.sundae>=99)||(key==='lollipop'&&save.life.bag.lollipop>=99)){reward('inventoryFull','bag');return}
  keys.clear();stopVoice()
  const inRoom=screen==='room'
  stopActivity=openTownPlay(dialog,key,inRoom?roomId:nearby??'home',inRoom?roomPart:0,{
    life:save.life,save:persist,voice,sound:()=>save.sound,enableSound:()=>{save.sound=true;persist();syncSound()},
    done:(cue,art)=>{close();if(key==='skate')room?.skate();else if(isHandsOn(key))room?.animate(key);if(key==='serve'||isHandsOn(key))void room?.refresh();reward(cue,art)},
    travel:travelTo
  },item)
}
function act(key:string) {
  if(screen!=='room'||station<0||!spotMatches(interiors[roomId][roomPart].choices[station],key))return
  if(isTownGame(key)||isHandsOn(key)){
    openTableGame(key)
    return
  }
  if(key==='wardrobe'||key==='poetry'){
    keys.clear();stopVoice();radio.pause()
    if(key==='wardrobe')voice(key)
    stopActivity=visitGame(dialog,key,save.sound,close,stay=>{
      if(stay){roomStart=interiors.home[1].choices.find(spot=>spot.key==='wardrobe')!.point[0];mount();voice('dressed')}
      else leaveRoom()
      if(!outfitIsSaved())toast('衣服穿好啦。这次只在本页保留，请大人检查浏览器空间。')
    },enabled=>{
      save.sound=enabled
      persist()
      syncSound()
      stopVoice()
    })
    return
  }
  if(key==='clawGame'||key==='skateGame'){
    keys.clear()
    stopActivity=openArcade(dialog,key,{
      voice, bell:()=>chime(true),
      prize:prize=>{const packed=winClawPrize(save.life,prize);if(packed)persist();return packed},
      lap:()=>{note(save.life,'mall','穿着轮滑鞋摘到了四颗星！','skateGame');persist()},
    })
    return
  }
  if(isStudio(key)){
    keys.clear();stopVoice()
    stopActivity=openStudio(dialog,key,{
      life:save.life,voice,sound:()=>save.sound,
      enableSound:()=>{save.sound=true;persist();syncSound()},
      save:()=>{const saved=persist();if(key==='blocks'||key==='fridge'||key==='table')void room?.refresh();return saved},
      done:(cue,art)=>{close();reward(cue,art)},
      travel:(place,part)=>{close();travelTo(place as Place,part)}
    })
    return
  }
  if((roomId==='school'||roomId==='grand'||roomId==='market'||roomId==='mall')&&key===extras[roomId].key){startRound(roomId);return}
  const cue=key as Cue
  if(doActivity(save.life,roomId,key)===fullBagMessage){reward('inventoryFull','bag');return}
  if(key==='skate')room?.skate()
  else{room?.animate(key);if(roomId==='grand')void room?.refresh()}
  persist();reward(cue)
}
async function saveLayout(){
  if(!draft || savingLayout || screen!=='setup' || mode!=='demo')return
  const edited=draft
  edited.rebase(save.maps.demo,save.demoRoads)
  if(ids.some(id=>!edited.pins[id].point))return
  const nextPins=structuredClone(edited.pins)
  for(const id of allPlaces)acceptPin(nextPins,id)
  const previous=save.maps.demo, previousRoads=save.demoRoads, previousFollow=save.followFamily
  if(JSON.stringify(previous)!==JSON.stringify(nextPins) || JSON.stringify(previousRoads??{})!==JSON.stringify(edited.roads))save.followFamily=false
  save.maps.demo=nextPins;save.demoRoads={...edited.roads};save.last='demo'
  savingLayout=true;app.inert=true;renderPanel()
  const ok=await persist()
  savingLayout=false;app.inert=false
  if(draft!==edited || mode!=='demo')return
  if(!ok){
    if(save.maps.demo===nextPins){save.maps.demo=previous;save.demoRoads=previousRoads;save.followFamily=previousFollow}
    renderPanel();return
  }
  draft=null;cover=true;zoom=1;viewCenter=[500,305];chime();mount();voice('welcome')
}
function parents(){active='home';cover=false;screen='setup';resetMotion();arrived=null;nearby=null;stopVoice();mount()}
function mapOptions(){
  pop('地图选项','<div class="family-menu">'+button('demo','布置手绘街区','btn primary')+
    button('amap','使用高德地图','btn secondary')+button('map-settings','高德服务设置','text-btn')+'</div>')
}
function mapSettings(){
  const override=customService()
  let fallback=''
  try{fallback=defaultService()}catch{}
  pop('地图服务','<form id="map-service-form"><label for="map-service-url">自建服务网址（可选）</label>'+
    '<input id="map-service-url" type="url" inputmode="url" autocomplete="url" placeholder="https://…" value="'+safe(override)+'">'+
    '<p>留空使用本站服务。同一 Wi-Fi 打开主机的游戏网址，地图配置由主机提供。</p>'+
    (fallback?'<p class="service-default">本站服务 '+safe(fallback)+'</p>':'')+
    '<p id="map-service-status" role="status"></p><div class="dialog-buttons">'+
    '<button type="submit" class="btn primary">使用此服务</button>'+button('close','返回','btn secondary')+'</div></form>')
  const form=el<HTMLFormElement>('map-service-form'),status=el('map-service-status')
  const submit=form.querySelector<HTMLButtonElement>('button[type="submit"]')!
  form.addEventListener('submit',async event=>{
    event.preventDefault()
    const input=el<HTMLInputElement>('map-service-url').value.trim()
    submit.disabled=true;status.textContent='正在检查地图服务…'
    try{
      const chosen=input?normalizedService(input):''
      if(!chosen&&override){
        storeService('');location.reload();return
      }
      const key=await browserKey(chosen||defaultService())
      if(!dialog.open||!form.isConnected)return
      if(!key)throw Error('服务尚未配置高德 Web 端 Key 和安全密钥。请由主机管理员配置一次。')
      storeService(chosen);if(mode!=='amap')save.followFamily=false;mode='amap';save.last=mode
      if(await persist())location.reload();else{close();parents()}
    }catch(error){
      if(form.isConnected){
        status.textContent=error instanceof TypeError?'无法连接。请确认网址已上线，并允许本游戏访问。':error instanceof Error?error.message:'地图服务未连接。'
        submit.disabled=false
      }
    }
  })
}
function installEntrances(preset:Entrances,follow:boolean){
  draft=null;mode=preset.mode
  if(mode==='demo'){
    save.demoRoads={...preset.roads}
    if(preset.outings)for(const id of outingIds)save.maps.demo[id]={point:[...(preset.outings[id]??places[id].seed)],confirmed:true}
  }
  ids.forEach((id,i)=>{save.maps[mode][id]={point:[...preset.points[i]],confirmed:true}})
  save.last=mode;save.followFamily=follow;hasHistory=true;persist()
}
function useEntrances(preset:Entrances,follow:boolean){
  close();resetMotion();installEntrances(preset,follow)
  screen='setup';active='home';nearby=null;arrived=null;cover=true;mount()
}
function showSharing(){pop('家庭入口',sharingPanel(household,confirmedEntrances(mode,pins(),save.demoRoads),save.followFamily===true))}
async function manageSharing(publish:boolean,hit:HTMLButtonElement){
  if(!household?.manager)return
  const preset=publish?confirmedEntrances(mode,pins(),save.demoRoads):null
  if(publish&&!preset)return
  hit.disabled=true
  try {
    household=await updateHousehold(preset)
    save.followFamily=publish;persist()
    if(dialog.open&&hit.isConnected)showSharing()
    toast(publish?'已共享这五个入口':'主机已停止共享')
  }catch(error){hit.disabled=false;toast(error instanceof Error?error.message:'无法更新主机共享。')}
}
function showFamilyLink(){
  const current=confirmedEntrances(mode,pins(),save.demoRoads)
  if(!current)return
  const link=gameLink(current,!!household)
  pop('家庭试玩链接','<p>家人打开后，点一次「使用这五个入口」即可。拿到链接的人能看到这些地点。</p>'+
    '<input class="family-link-input" id="family-link" readonly aria-label="家庭试玩链接" value="'+safe(link)+'">'+
    '<div class="dialog-buttons">'+button('copy-family-link','复制链接','btn primary')+button('close','好了','btn secondary')+'</div>')
}
async function copyFamilyLink(){
  const input=el<HTMLInputElement>('family-link')
  try{await navigator.clipboard.writeText(input.value);toast('家庭链接已复制')}
  catch{input.focus();input.select();toast(document.execCommand('copy')?'家庭链接已复制':'请长按或按 Ctrl+C 复制链接')}
}
function parentMenu(){
  const time=loadPlaytime()
  const timer=time.minutes?'<p class="playtime-summary">本次限时 '+time.minutes+' 分钟'+(time.breakStartedAt?' · 正在休息 '+formatPlaytime(time.breakRemaining):time.startedAt?' · 剩余 '+formatPlaytime(time.remaining):'')+'</p>':'<p class="playtime-summary">当前不限时，建议为幼儿设置 15–20 分钟。</p>'
  pop('家长设置','<div class="family-menu">'+button('playtime-settings',icon('sun',20)+'单次游玩时间','btn secondary')+button('edit-pins',icon('map',20)+'调整手绘地图','btn secondary')+button('family-places','家庭入口','btn secondary')+button('map-options','地图选项','btn secondary')+button('help',icon('guide',20)+'操作说明','btn secondary')+button('privacy',icon('lock',20)+'隐私与存档','btn secondary')+'</div>'+timer+'<div class="dialog-buttons">'+button('change-parent-pin','更换家长码','text-btn')+button('close','继续玩','btn primary')+'</div>')
}
function showParentPin(mode:'create'|'verify'|'change'='verify',after:()=>void=parentMenu){
  const creating=mode==='create'
  pop(creating?'请家长设置四位家长码':'请家长验证',`<form id="parent-pin-form" class="parent-pin-form" data-mode="${mode}"><p>${creating?'用于游玩时限、提前结束打工和修改家长设置。孩子无需输入即可继续正常游戏。':'输入四位家长码后继续；不再使用孩子也能学会的长按退出。'}</p><label>家长码<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required aria-label="四位家长码"></label>${creating||mode==='change'?'<label>再输入一次<input name="confirm" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required aria-label="再次输入家长码"></label>':''}<p class="parent-pin-error" role="alert"></p><div class="dialog-buttons"><button class="btn primary" type="submit">${creating?'设置家长码':'确认'}</button>${button('close','先不设置','btn secondary')}</div></form>`)
  const form=dialog.querySelector<HTMLFormElement>('#parent-pin-form')!
  form.addEventListener('submit',async event=>{
    event.preventDefault()
    const pin=form.elements.namedItem('pin') as HTMLInputElement
    const confirm=form.elements.namedItem('confirm') as HTMLInputElement|null
    const error=form.querySelector<HTMLElement>('.parent-pin-error')!
    const submit=form.querySelector<HTMLButtonElement>('button[type=submit]')!
    submit.disabled=true
    try{
      if(creating||mode==='change'){
        if(pin.value!==confirm?.value)throw Error('两次输入不一样，请再试一次。')
        await setParentPin(pin.value)
      }else if(!await verifyParentPin(pin.value))throw Error('家长码不正确，请家长再试一次。')
      after()
    }catch(reason){
      error.textContent=reason instanceof Error?reason.message:'暂时无法验证，请重试。'
      submit.disabled=false;pin.select()
    }
  })
  form.querySelector<HTMLInputElement>('input')!.focus()
}
function family(){
  parentMenu()
}
function showPlaytimeSettings(){
  const current=loadPlaytime()
  const choices=[10,15,20,30,45,60,0].map(minutes=>{
    const art=minutes===0?'rainbow':minutes===10?'sunCloud':minutes===20?'sun':minutes>=45?'moon':'rainbow'
    return `<button type="button" data-play-minutes="${minutes}" class="playtime-choice${current.minutes===minutes?' selected':''}" aria-pressed="${current.minutes===minutes}"><span aria-hidden="true">${minutes===0?'∞':shopArt(art)}</span><b>${minutes?minutes+' 分钟':'不限时'}</b></button>`
  }).join('')
  pop('单次游玩时间','<p>只统计本页面正在使用的时间，切到后台会暂停计时。连续 1 分钟没有触摸或按键，会自动暂停并退还这 1 分钟；动一下屏幕就继续。到时自动进入 5 分钟休息，不能由孩子长按跳过。</p><div class="playtime-choices">'+choices+'</div><p class="playtime-current" role="status">当前：'+(current.minutes?current.minutes+' 分钟':'不限时')+'</p><div class="dialog-buttons">'+button('close','完成','btn primary')+'</div>')
  dialog.querySelectorAll<HTMLButtonElement>('[data-play-minutes]').forEach(control=>control.addEventListener('click',()=>{
    setPlaytimeLimit(Number(control.dataset.playMinutes))
    playFoley('snap',save.sound)
    showPlaytimeSettings()
  }))
}
function info(topic:string) {
  if(topic==='help')pop('家长玩法说明','<ol class="guide"><li><b>布置街区</b>拖房子可以搬家，点“调道路”可以拖动路口。确认布局后，把“出发”交给孩子。以后可在“家长”里再调整。</li><li><b>点图就能玩</b>电脑上先把鼠标停在一张地点图片上，听听那里能玩什么，再点一下出发。进屋后可以点房间照片、画面里的物件或旁边的大图。孩子停下来时，小手会指一个可以点的地方。点耳朵可以重听当前玩法。</li><li><b>也能用键盘</b>方向键或 WASD 控制兔兔，空格进门或玩身旁的物品，Esc 回到街上。高德地图上先点一个目的地，再用方向键沿路线走。</li></ol>'+button('close','知道了','btn primary'))
  else if(topic==='privacy')pop('隐私与本机存档','<p>这里不需要账户，不会申请 GPS。五个入口、书包和手记留在这个浏览器；换浏览器不会自动同步。</p><p>手绘模式不请求地图服务。高德模式会联网加载地图。所选地图服务和高德会收到地点查询和路线坐标。此游戏的地图由开发者提供。</p><div class="dialog-buttons">'+button('erase','删除本机地点和进度','btn secondary')+button('close','返回游戏','btn primary')+'</div>')
  else if(topic==='bag'){
    voice('bag')
    const contents=(Object.keys(itemNames) as (keyof typeof itemNames)[]).filter(id=>save.life.bag[id]>0)
    const photos=save.life.photos.map((photo,i)=>button('view-photo','<img loading="lazy" decoding="async" src="'+photo+'" alt=""><b>兔兔的照片</b>','collect-card photo-card',`data-index="${i}" aria-label="看第${i+1}张照片"`)).join('')
    pop('小书包',contents.length||photos?'<div class="collection bag-items">'+contents.map(id=>{
      if(id==='drawing'&&save.life.drawings.length){
        const legacy=save.life.bag.drawing-save.life.drawings.length
        const art=save.life.drawings.map((drawing,index)=>button('view-drawing',sheet(drawing)+'<b>彩色画</b>','collect-card art-card',`data-index="${index}" aria-label="看第${index+1}张画"`)).join('')
        return art+(legacy?'<div class="collect-card">'+sticker('draw',62)+'<b>彩色画</b><span>× '+legacy+'</span></div>':'')
      }
      const snack=id!=='drawing'
      const title=id==='fruitBasket'?'分水果':id==='sundae'?'吃冰淇淋':itemNames[id]
      const picture=carriedArt(id,save.life,62)
      const inside=picture+'<b>'+title+'</b><span>× '+save.life.bag[id]+'</span>'
      return snack?button('snack',inside,'collect-card snack-card',`data-item="${id}" aria-label="${title}" data-guide="${activityPreview(bagGames[id],roomId)}"`):'<div class="collect-card">'+inside+'</div>'
    }).join('')+photos+'</div>':'<div class="kid-empty">'+sticker('bag',94)+'<p>还空着呢</p><small>去幼儿园画画、去公园野餐，小书包就会装满啦。</small></div>')
  }else{
    voice('album')
    const entries=[...save.life.diary].reverse()
    pop('我的贴纸',(save.life.crafts.length?button('crafts','🎨 打开作品盒','btn secondary'):'')+(entries.length?'<div class="collection album">'+entries.map(entry=>'<div class="collect-card" aria-label="'+safe(entry.title)+'" title="'+safe(entry.title)+'">'+sticker(typeof entry.sticker==='string'?entry.sticker:entry.place,58)+'</div>').join('')+'</div>':'<div class="kid-empty">'+sticker('album',94)+'<p>等兔兔来贴</p><small>玩一个新游戏，就能得到一张新贴纸。</small></div>'))
  }
}
function showCrafts(requested:number){
  const designs=[...save.life.crafts].reverse(),last=Math.max(0,Math.ceil(designs.length/4)-1)
  const page=Math.max(0,Math.min(Math.floor(requested),last))
  const cards=designs.slice(page*4,page*4+4).map(c=>button('view-craft',craftPicture(c.game,c.picks,c.slots)+'<b>'+pictureGames[c.game].label+'</b>','craft-card','data-id="'+c.id+'" data-page="'+page+'"')).join('')
  const pages=last?'<div class="craft-pages">'+button('crafts','← 上一页','btn secondary','data-page="'+(page-1)+'"'+(page===0?' disabled':''))+button('crafts','下一页 →','btn secondary','data-page="'+(page+1)+'"'+(page===last?' disabled':''))+'</div>':''
  pop('兔兔的作品盒','<div class="craft-collection">'+cards+'</div>'+pages)
}
document.addEventListener('click',event=>{
  const hit=(event.target as Element).closest<HTMLButtonElement>('button[data-action]');if(!hit||hit.disabled)return
  const action=hit.dataset.action!,id=hit.dataset.place as Place
  if(action==='close')close()
  else if(action==='business')openFatBunny()
  else if(action==='playtime-settings')showPlaytimeSettings()
  else if(action==='change-parent-pin')showParentPin('change')
  else if(['help','privacy','diary','bag'].includes(action))info(action)
  else if(action==='crafts')showCrafts(Number(hit.dataset.page)||0)
  else if(action==='view-craft'){
    const craft=save.life.crafts.find(c=>c.id===hit.dataset.id)
    if(craft)pop(pictureGames[craft.game].label,craftPicture(craft.game,craft.picks,craft.slots)+button('crafts','回作品盒','btn secondary','data-page="'+(Number(hit.dataset.page)||0)+'"'))
  }
  else if(action==='view-drawing'){
    const drawing=save.life.drawings[Number(hit.dataset.index)]
    if(drawing)pop('兔兔的画',sheet(drawing,'class="bag-paper"')+button('bag','回书包','btn secondary'))
  }
  else if(action==='view-photo'){
    const photo=save.life.photos[Number(hit.dataset.index)]
    if(photo)pop('兔兔的照片','<img class="bag-photo" decoding="async" src="'+photo+'" alt="幼儿园拍的照片">'+button('bag','回书包','btn secondary'))
  }
  else if(action==='demo'||action==='amap')switchMode(action)
  else if(action==='city'){const word=el<HTMLInputElement>('search-word').value.trim();if(!street)toast('请先连接高德地图。');else if(!word)toast('先输入城市名，例如“洛阳”。');else{searchId++;el('search-results').replaceChildren();street.city(word);toast('已请求切换城市视野，原有地点不会改变。')}}
  else if(action==='family')family()
  else if(action==='map-options')mapOptions()
  else if(action==='map-settings')mapSettings()
  else if(action==='family-places')showSharing()
  else if(action==='publish-household'||action==='stop-household')void manageSharing(action==='publish-household',hit)
  else if(action==='use-household'&&household?.preset)useEntrances(household.preset,true)
  else if(action==='make-family-link')showFamilyLink()
  else if(action==='copy-family-link')void copyFamilyLink()
  else if(action==='accept-family-link'&&invite){const selected=invite;invite=null;useEntrances(selected,false)}
  else if(action==='edit-pins')switchMode('demo')
  else if((action==='layout-places'||action==='layout-roads') && draft){
    draft.tool=action==='layout-roads'?'road':'place'
    mount()
  }
  else if(action==='corner' && draft)selectLayoutTarget({kind:'road',id:Number(hit.dataset.corner)})
  else if(action==='save-layout')void saveLayout()
  else if(action==='cancel-layout' && !savingLayout){draft=null;cover=true;zoom=1;mount()}
  else if(action==='retry-live')mount()
  else if(action==='hear'||action==='guide-hear'){guide.point();replay(true)}
  else if(action==='snack'&&dialog.open){
    const item=hit.dataset.item as keyof typeof bagGames
    if(Object.hasOwn(bagGames,item)&&save.life.bag[item])openTableGame(bagGames[item],item)
  }
  else if(action==='round-pick'&&round)pickToy(hit.dataset.toy||'')
  else if(action==='round-hear'&&round)say(cueFor(round),true)
  else if(action==='round-song'&&round?.place==='school'){stopVoice();playSong(save.life.melody)}
  else if(action==='round-restart'&&round)startRound(round.place)
  else if(action==='rooms'&&screen==='room')pop('去哪个房间？',roomChoices(roomId,roomPart))
  else if(action==='switch-room'&&hit.dataset.part!==undefined){if(dialog.contains(hit))close();switchRoom(Number(hit.dataset.part))}
  else if(action==='restore-outfit'&&screen==='room'&&roomId==='home'&&roomPart===1){changeBack();mount()}
  else if(action==='play')play(hit.dataset.key as RoomAction,true)
  else if(action==='flavor'){close();play(hit.dataset.key as Cue)}
  else if(action==='place'&&displayedPlaces().includes(id))selectPlace(id)
  else if(action==='result'){const row=searchResults[Number(hit.dataset.index)];if(row){street?.focus(row.point);pick(row.point);el('search-results').replaceChildren();el<HTMLInputElement>('search-word').value=''}}
  else if(action==='confirm'&&screen==='setup'){acceptPin(pins(),active);persist();chime();const next=ids.find(id=>!pins()[id].confirmed);if(next)selectPlace(next);else{cover=true;mount();voice('welcome')}}
  else if(action==='start')startGame()
  else if(action==='go'&&displayedPlaces().includes(id))void go(id)
  else if(action==='enter')enter()
  else if(action==='ride'&&screen==='world'&&destination){const next=destination;resetMotion();active=next;position=[...entrance(next)];arrived=next;nearby=next;enter()}
  else if(action==='return')leaveRoom()
  else if(action==='retry-room')mount()
  else if(action==='parents'||action==='atlas'){if(screen!=='setup')parents();else window.scrollTo({top:0,behavior:'smooth'})}
  else if(action==='fit'||action==='zoom-in'||action==='zoom-out'){
    const amount=action==='zoom-in'?1:-1
    if(street){if(action==='fit')street.fit();else street.zoom(amount)}
    else if(mode==='demo'){zoom=action==='fit'?1:Math.max(1,Math.min(2.8,zoom+amount*.4));viewCenter=screen==='world'?position:draft?.tool==='road'?streets.corners[draft.corner]:(draft?.pins??pins())[active].point||[500,305];updateView()}
  }
  else if(action==='sound'){save.sound=!save.sound;persist();syncSound();if(!save.sound){stopVoice();radio.pause()}else if(screen==='world'||screen==='room'||cover)voice(cover?'welcome':screen==='world'?'world':interiorCue());else chime()}
  else if(action==='erase')pop('确定删除本机存档？','<p>五个地点、书包和手记都会清空，不能撤销。</p><div class="dialog-buttons">'+button('close','保留存档','btn secondary')+button('erase-yes','确定删除','btn primary')+'</div>')
  else if(action==='erase-yes'){void progress.reset().then(()=>{try{storeService('')}catch{}changeBack();toast('已清空本机游戏存档。')},()=>toast('这次没有清空存档，请重试。'))}
})
document.addEventListener('click',event=>{
  const target=(event.target as Element).closest<HTMLButtonElement>('[data-work]')
  if(!target||screen!=='world'||mode!=='demo'||isEyeFrozen()||isPlaytimeBlocked())return
  const site=WORK_SITES.find(item=>item.id===target.dataset.work)
  if(site)openFatBunny('work',site.jobId)
})
function syncSound(){const control=app.querySelector<HTMLButtonElement>('[data-action="sound"]');if(control){control.innerHTML=icon(save.sound?'sound':'mute',22);control.setAttribute('aria-label',save.sound?'关闭声音':'开启声音');control.setAttribute('aria-pressed',String(save.sound))}}
function direction():Point {
  if(dialog.open)return [0,0]
  const east=Number(keys.has('ArrowRight')||keys.has('d'))-Number(keys.has('ArrowLeft')||keys.has('a')),south=Number(keys.has('ArrowDown')||keys.has('s'))-Number(keys.has('ArrowUp')||keys.has('w')),len=Math.hypot(east,south)||1
  return [east/len,south/len]
}
window.addEventListener('keydown',event=>{
  if(isEyeFrozen()||isPlaytimeBlocked()||dialog.open||screen==='setup'||event.ctrlKey||event.altKey||event.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test((event.target as Element)?.tagName))return
  const key=event.key.length===1?event.key.toLowerCase():event.key
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(key)){
    event.preventDefault();keys.add(key)
    if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur()
  }
  if(key===' '&&!event.repeat){if((event.target as Element)?.closest('button'))return;event.preventDefault();if(screen==='world')enter();else if(station>=0)play(interiors[roomId][roomPart].choices[station].key)}
  if(key==='Escape'&&screen==='room')leaveRoom()
})
window.addEventListener('keyup',event=>keys.delete(event.key.length===1?event.key.toLowerCase():event.key))
window.addEventListener('blur',()=>keys.clear())
document.addEventListener('visibilitychange',()=>{if(document.hidden)keys.clear()})
let last=0
function frame(time:number){
  const active=screen==='world'&&!dialog.open&&!document.hidden&&!isEyeFrozen()&&!isPlaytimeBlocked()&&(mode==='demo'||street)
  if(active&&time-last<1000/30-2){requestAnimationFrame(frame);return}
  const dt=Math.min((time-last)/1000,.045);last=time
  if(active){
    const dir=direction(),manual=!!(dir[0]||dir[1])
    if(manual||auto){
      if(manual){autoDoor=null;if(auto){auto=false;renderPanel()}if(dir[0])facingLeft=dir[0]<0}
      if(mode==='demo'){
        if(manual){if(route.length){route=[];shownTrail=[];drawTrail()}arrived=null;position=manualStep(position,dir,dt*115,streets)}
        else {const before=position;position=travel(route,position,dt*151);if(Math.abs(before[0]-position[0])>.01)facingLeft=before[0]>position[0];if(!route.length){auto=false;arrived=destination;renderPanel()}}
      }else if(realTrack){
        const speed=manual?liveDirection(realTrack,dir):1
        moveTrack(dt*65*speed)
      }else if(manual&&!keyboardHint){keyboardHint=true;voice('world')}
      paintActor();updateNear()
      if(!auto&&autoDoor&&arrived===autoDoor&&nearby===autoDoor)enter()
    }
  }
  if(active)requestAnimationFrame(frame)
  else window.setTimeout(()=>requestAnimationFrame(frame),250)
}
function offerInvite(incoming:ReturnType<typeof takeInvite>){
  if(incoming.invalid){toast('家庭链接不完整，请重新复制。');return}
  if(!incoming.preset || JSON.stringify(confirmedEntrances(mode,pins(),save.demoRoads))===JSON.stringify(incoming.preset))return
  close();invite=incoming.preset
  pop('使用家庭入口？','<p>家人分享了'+mapName(invite.mode)+'上的家、幼儿园、爷爷奶奶家、商场和菜市场。采用后，已有的游戏作品和书包会保留。</p>'+
    '<div class="dialog-buttons">'+button('accept-family-link','使用这五个入口','btn primary')+button('close','保留当前设置','btn secondary')+'</div>')
}
async function boot(){
  installInteractionMotion()
  progress=await openProgress(slot=>{
    const oldMap=JSON.stringify([pins(),mode==='demo'?save.demoRoads:null])
    Object.assign(save.life,slot.save.life)
    Object.assign(save,{...slot.save,life:save.life})
    hasHistory=slot.played
    if(!hasHistory){
      draft=null;mode='demo';active='home';zoom=1;viewCenter=[500,305];close();parents();return
    }
    syncSound()
    if(oldMap!==JSON.stringify([pins(),mode==='demo'?save.demoRoads:null])){
      if(screen==='setup' && draft && mode==='demo'){
        draft.rebase(save.maps.demo,save.demoRoads);paintNeighborhood();renderPanel()
      }else if(screen==='setup'){
        cover=confirmed(pins())===5;mount()
      }else if(screen==='world' && mode==='demo'){
        const target=autoDoor
        resetMotion();paintNeighborhood();position=nearest(position,streets).point
        drawTrail();paintActor();updateNear()
        if(target)void go(target)
      }
    }
  },toast,()=>!dialog.open)
  save=structuredClone(progress.initial.save);mode=save.last;hasHistory=progress.initial.played
  const dressed=await takeDeparture()
  const incoming=takeInvite()
  household=await getHousehold()
  if(household?.preset && (!hasHistory||save.followFamily))installEntrances(household.preset,true)
  else if(household && !household.preset && save.followFamily){save.followFamily=false;persist()}
  active=ids.find(id=>!pins()[id].confirmed)||'home'
  cover=confirmed(pins())===5
  if(dressed&&cover)startGame()
  else {mount();if(dressed)toast('衣服穿好啦，请大人先确认五个入口。')}
  if(dressed&&!outfitIsSaved())toast('衣服穿好啦。这次只在本页保留，请大人检查浏览器空间。')
  requestAnimationFrame(frame)
  window.addEventListener('hashchange',()=>offerInvite(takeInvite()))
  offerInvite(location.hash.startsWith('#tutu-family=')?takeInvite():incoming)
  if(!resumeEyeShift())activatePlaytimeGuard()
}
function syncFatBunnyBadge(next:FatBunnyState){
  const btn=app.querySelector<HTMLButtonElement>('[data-action="business"]')
  if(!btn)return
  btn.setAttribute('aria-label','胖兔来了 · '+next.coins+'🪙')
  const span=btn.querySelector('span')
  if(span)span.textContent='胖兔来了 · '+next.coins+'🪙'
  const num=btn.querySelector('.fb-pill-num')
  if(num)num.textContent=String(next.coins)
}
function openFatBunny(initialTab:'work'|'buy'|'shops'|'gallery'='work',jobId?:string){
  if(isEyeFrozen()||isPlaytimeBlocked())return
  close()
  keys.clear();stopVoice()
  stopActivity=openFatBunnyHub(dialog,{
    sound:()=>save.sound,
    voice,
    parentOverride:parentForShift,
    onStateChange:syncFatBunnyBadge
  },initialTab,jobId)
}
let playtimeGuardMounted=false
function afterEyeShift(next:FatBunnyState,paid:boolean){
  syncFatBunnyBadge(next)
  activatePlaytimeGuard()
  if(paid&&!loadPlaytime().breakStartedAt)openFatBunny('buy')
}
function parentForShift(onVerified:()=>void){
  showParentPin(hasParentPin()?'verify':'create',()=>{onVerified();close();parents()})
}
function resumeEyeShift(){
  return resumeEyeFreezeIfNeeded(()=>save.sound,afterEyeShift,voice,parentForShift)
}
function activatePlaytimeGuard(){
  if(playtimeGuardMounted||isEyeFrozen())return
  playtimeGuardMounted=true
  mountPlaytimeGuard({
    openParent:done=>showParentPin(hasParentPin()?'verify':'create',()=>{
      configurePlaytime(loadPlaytime().minutes)
      done()
    }),
    voice,
    sound:()=>save.sound,
  })
}
void boot()
