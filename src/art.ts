import { tourURL } from './tour-art'
import { places, type Place, type Point } from './state'
import { streetEdges } from './roads'
import { actorImage } from './travel-outfit'
import { spriteHeight, walkingFigure } from './room-scale'
import { stickerAt } from './stickers'

const drawings: Record<string,string> = {
  home:'<path d="m3 11 9-8 9 8M5.8 9.5v11h12.4v-11M10 20v-6h4v6"/>',
  school:'<path d="M3 21h18M5 20V9l7-5 7 5v11M12 4V2l5 1-5 2M9 20v-5h6v5"/><circle cx="12" cy="10" r="1.5"/>',
  grand:'<path d="m2 11 10-8 10 8M5 10v11h14V10M12 18s-5-2.5-4-5q1-2.5 4 0 3-2.5 4 0c1 2.5-4 5-4 5Z"/>',
  mall:'<path d="M4 10v11h16V10M2.8 7l2-4h14.4l2 4v3q-2 3-4.7 0-2 3-4.5 0-2.5 3-4.5 0-2.5 3-4.7 0ZM9 21v-6h6v6"/>',
  market:'<path d="m3 10 2.4 10h13.2L21 10ZM2 10h20M7 10l4-7m6 7-4-7m-5 10 1 4m3-4v4m4-4-1 4"/>',
  map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Zm6-2v16m6-14v16"/>',
  journal:'<path d="M6 3h13v18H6a2 2 0 0 1-2-2V5q0-2 2-2ZM8 3v18m3-13h5m-5 4h4"/>',
  guide:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4 2.4c-1.2.7-1.5 1.2-1.5 2.5m0 3h.01"/>',
  point:'<path d="M19 10c0 6-7 11-7 11S5 16 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.4"/>',
  layers:'<path d="m3 8 9-5 9 5-9 5Zm0 4.5 9 5 9-5m-18 4.5 9 5 9-5"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4Z"/>',
  arrow:'<path d="M3 12h16m-6-6 6 6-6 6"/>',back:'<path d="M21 12H5m6-6-6 6 6 6"/>',
  check:'<path d="m4 12 5 5L20 6"/>',plus:'<path d="M12 4v16M4 12h16"/>',minus:'<path d="M4 12h16"/>',
  focus:'<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  replay:'<path d="M5 6.5A8.5 8.5 0 1 1 3.6 13M5 2.8v4.8h4.8"/><path d="m10 9 5 3-5 3Z" fill="currentColor" stroke="none"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3Zm12-1q4 4 0 8m3-11q7 7 0 14"/>',mute:'<path d="M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5"/>',
  star:'<path d="m12 2 2.5 6.8 7 .6-5.6 4.6 1.7 7-5.6-4-5.6 4 1.7-7-5.6-4.6 7-.6Z"/>',
  flag:'<path d="M5 22V4m0 1q4-4 8-1t7-1v10q-3 3-7 1t-8 1"/>',
  shoe:'<path d="M3 14q4 1 6-3l2-6 4 2q-1 5 4 7 3 1 3 4v2H3Zm0 3h18m-8-6 2-1m0 3 2-1"/>',
  sprout:'<path d="M12 21v-9M4 5q8 0 8 8-8 0-8-8Zm16-2q-7 1-8 9 8-1 8-9Z"/>',
  bag:'<path d="M5 8h14l2 13H3Zm3 0V7a4 4 0 0 1 8 0v1"/>',
  edit:'<path d="m4 16 11-11 4 4L8 20l-5 1ZM13 7l4 4m2-8 2 2"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>', search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  keys:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.2m4 0h.2m4 0h.2m3 0h.2M6 12h.2m4 0h.2m4 0h.2M7 16h10"/>',
  leaf:'<path d="M20 3Q6 2 5 11c-1 8 8 10 12 4q3-5 3-12ZM4 21l10-12"/>',
  door:'<path d="M4 21h16M6 21V3h12v18M9 20V6l6-1v15m-2-7h.1"/>',
  car:'<path d="m3 13 3-6h10l4 6m-17 0h18v6H3Zm3 6v2m12-2v2m-13-6h2m10 0h2"/>'
  ,trash:'<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6m4-6v6"/>'
}
export function icon(name: string, size=20) {
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(drawings[name]||drawings.star)+'</svg>'
}
export function child(held?:'bear'|'basket'|null) {
  const height = spriteHeight(90,walkingFigure)
  return '<ellipse cx="35" cy="91" rx="18" ry="3" fill="#393122" opacity=".19"/>'+
    '<image href="'+actorImage()+'" x="'+(35-height/2)+'" y="'+(91-height*walkingFigure.sole)+'" width="'+height+'" height="'+height+'" preserveAspectRatio="xMidYMid meet"/>'+
    (held?stickerAt(held,5,held==='basket'?49:43,23):'')
}
// The wardrobe exports a transparent 570 × 724 portrait, including hats and hair.
export function tutuPortrait(sleeping=false){
  const mask=sleeping?`<g fill="none" stroke-linecap="round">
    <path d="M210 157h148" stroke="#846d9a" stroke-width="11"/>
    <path d="M218 153Q218 134 243 133L327 133Q350 134 350 153Q347 185 320 182C300 182 298 163 284 163S265 184 246 182Q222 182 218 153Z" fill="#b6abd9" stroke="#e9e6ff" stroke-width="3"/>
    <path d="M237 153q13 13 26 0m42 0q13 13 26 0" stroke="#665276" stroke-width="4"/>
    <path d="M283 138l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z" fill="#ffedab"/>
  </g>`:''
  return '<svg class="tutu-portrait" viewBox="109 0 352 305" role="img" aria-label="兔兔"><image href="'+actorImage()+'" width="570" height="724"/>'+mask+'</svg>'
}
export const avatarIcon = (size=66,held?:'bear'|'basket'|null) => '<svg viewBox="0 0 70 95" width="'+size*.74+'" height="'+size+'" overflow="visible" aria-hidden="true">'+child(held)+'</svg>'
export function marker(id: Place, active: boolean, done: boolean) {
  const {color,name}=places[id], labelWidth=name.length*15+22
  return '<ellipse cy="1" rx="15" ry="5" fill="#526653" opacity=".22"/>'+(active?'<ellipse cy="1" rx="24" ry="9" fill="none" stroke="'+color+'" stroke-width="2" stroke-dasharray="3 4"/>':'')+'<path d="M-19-28a19 19 0 1 1 38 0c0 12-12 19-19 29-7-10-19-17-19-29Z" fill="'+color+'" stroke="#fffcf2" stroke-width="3"/><g color="#fffdf2" transform="translate(-10 -39)">'+icon(id,20)+'</g>'+(done?'<circle cx="15" cy="-43" r="7" fill="#3b694e" stroke="#fff" stroke-width="2"/><path d="m12-43 2 2 4-5" fill="none" stroke="white" stroke-width="1.5"/>':'')+'<rect x="'+(-labelWidth/2)+'" y="6" width="'+labelWidth+'" height="22" rx="9" fill="#fffaf0" stroke="#c6c5a4" stroke-width="1.2"/><text text-anchor="middle" y="21" font-family="Microsoft YaHei,sans-serif" fill="#374b3c" font-weight="700" font-size="13">'+name+'</text>'
}
function tree(sceneX:number,sceneY:number,scale=1,variant=0) {
  const kind=variant%5
  const shadow='<ellipse cx="2" cy="5.5" rx="13" ry="4.6" fill="#6f8964" opacity=".2"/>'
  const trunk='<path d="M-1.5 6C-1.5-2-1-10 0-18C1-10 1.5-2 1.5 6Z" fill="#9c7e5d"/><path d="M0 5v-21" stroke="#806549" stroke-width="1.4" stroke-linecap="round"/>'
  if(kind===2){
    return '<g transform="translate('+sceneX+' '+sceneY+') scale('+scale+')">'+shadow+trunk+
      '<path d="M0-35L-11-18H11Z" fill="#769f7b" stroke="#628a69" stroke-width="1.2" stroke-linejoin="round"/>'+
      '<path d="M0-26L-13-9H13Z" fill="#84ad83" stroke="#628a69" stroke-width="1.2" stroke-linejoin="round"/>'+
      '<path d="M-2-27l-5 8m4-1l-5 8" stroke="#c3dbb0" stroke-width="1.5" stroke-linecap="round" opacity=".75"/></g>'
  }
  if(kind===4){
    return '<g transform="translate('+sceneX+' '+sceneY+') scale('+scale+')">'+shadow+trunk+
      '<circle cx="-6" cy="-16" r="8.5" fill="#efb2be" stroke="#c98595" stroke-width="1.2"/>'+
      '<circle cx="6" cy="-15" r="8" fill="#f3bec9" stroke="#c98595" stroke-width="1.2"/>'+
      '<circle cx="0" cy="-23" r="9.2" fill="#f7cbd4" stroke="#c98595" stroke-width="1.2"/>'+
      '<circle cx="-3" cy="-25" r="2.2" fill="#fff5f7" opacity=".8"/><circle cx="5" cy="-19" r="1.6" fill="#fff5f7" opacity=".75"/></g>'
  }
  const fills=['#8eb67d','#9fc07f','#7da885','#b0c681']
  const lights=['#b7d49c','#c8dc9f','#a4c9a8','#d4e0a3']
  const fill=fills[variant%4], light=lights[variant%4]
  const berries=kind===1?'<circle cx="-5" cy="-17" r="1.5" fill="#e58669"/><circle cx="4" cy="-22" r="1.4" fill="#f2c464"/><circle cx="6" cy="-13" r="1.5" fill="#e58669"/>':''
  return '<g transform="translate('+sceneX+' '+sceneY+') scale('+scale+')">'+shadow+trunk+
    '<circle cx="-7" cy="-15" r="8.5" fill="'+fill+'" stroke="#6a8f6a" stroke-width="1.2"/>'+
    '<circle cx="7" cy="-14" r="8" fill="'+fill+'" stroke="#6a8f6a" stroke-width="1.2"/>'+
    '<circle cx="0" cy="-22" r="9.5" fill="'+fill+'" stroke="#6a8f6a" stroke-width="1.2"/>'+
    '<ellipse cx="-2.5" cy="-24.5" rx="5.5" ry="3.8" fill="'+light+'" opacity=".75"/>'+berries+'</g>'
}
function bush(sceneX:number,sceneY:number,scale=1,flower='#f6cf71') {
  return '<g transform="translate('+sceneX+' '+sceneY+') scale('+scale+')"><ellipse cx="1" cy="3" rx="13" ry="4" fill="#77916b" opacity=".18"/>'+
    '<path d="M-11 2q-2-8 6-9 5-6 11-1 7 1 6 10Z" fill="#9bc087" stroke="#759b6d" stroke-width="1.2"/>'+
    '<circle cx="-4" cy="-3" r="1.7" fill="'+flower+'"/><circle cx="3" cy="-5" r="1.5" fill="#fff8e8"/><circle cx="7" cy="-1.5" r="1.6" fill="'+flower+'"/></g>'
}
function flowerCluster(sceneX:number,sceneY:number,color='#f2a8b8') {
  return '<g transform="translate('+sceneX+' '+sceneY+')" opacity=".88">'+
    '<path d="M0 4v-4m-5 5 1-3m9 3-1-3" stroke="#7ea26d" stroke-width="1.2" stroke-linecap="round"/>'+
    '<circle cx="0" cy="-1" r="2.2" fill="'+color+'"/><circle cx="0" cy="-1" r=".9" fill="#ffe88d"/>'+
    '<circle cx="-4.5" cy="1.5" r="1.8" fill="#fff7dc"/><circle cx="-4.5" cy="1.5" r=".7" fill="#eab354"/>'+
    '<circle cx="4.5" cy="1.8" r="1.7" fill="'+color+'"/><circle cx="4.5" cy="1.8" r=".7" fill="#ffe88d"/></g>'
}
function building(sceneX:number,sceneY:number,scale:number,roof:string,wall:string,kind=0) {
  const awning=kind===2?'<path d="m-25-20 51 0 6 9h-62Z" fill="#fbefca" stroke="#989077"/><path d="m-17-20-3 9m15-9-1 9m14-9 1 9m12-9 3 9" stroke="'+roof+'" stroke-width="6"/>':''
  return '<g transform="translate('+sceneX+' '+sceneY+') scale('+scale+')" opacity=".92"><ellipse cx="2" cy="3.5" rx="35" ry="7.5" fill="#778c6a" opacity=".18"/>'+
    '<rect x="13" y="-48" width="7" height="14" rx="2" fill="#d9c6a5" stroke="#a19378" stroke-width="1.2"/>'+
    '<rect x="-26" y="-31" width="52" height="31" rx="3" fill="'+wall+'" stroke="#a59a7f" stroke-width="1.3"/>'+
    '<path d="M26-30 33-36V-6l-7 6Z" fill="#d3c8ab" stroke="#a59a7f" stroke-width="1.1" stroke-linejoin="round"/>'+
    '<path d="M-26-26h52v3h-52Z" fill="#8b7d64" opacity=".1"/>'+
    '<path d="m-31-28 10-19q2-3 5-3h40q3 0 5 3l6 16-7 3Z" fill="'+roof+'" stroke="#968570" stroke-width="1.4" stroke-linejoin="round"/>'+
    '<path d="m-22-34 4.5-9m4.5 9 4.5-9m4.5 9 4.5-9m4.5 9 4.5-9m4.5 9 4.5-9" stroke="#fff8ea" opacity=".32" stroke-width="1.8" stroke-linecap="round"/>'+
    '<path d="M-6 0v-14q6-6 12 0V0Z" fill="#a2876b" stroke="#856e56" stroke-width="1.1"/><circle cx="3" cy="-7" r="1.1" fill="#f7e2b3"/>'+
    '<g fill="#9ec2be" stroke="#fbf5e4" stroke-width="2"><rect x="-21" y="-21" width="9" height="10" rx="2"/><rect x="12" y="-21" width="9" height="10" rx="2"/></g>'+
    '<path d="M-20-16h7m17 0h7" stroke="#eef7f4" stroke-width="1.2" opacity=".8"/>'+awning+'</g>'
}
function apartment(sceneX:number,sceneY:number,scale:number,color:string) {
  return '<g transform="translate('+sceneX+' '+sceneY+') scale('+scale+')" opacity=".9"><ellipse cx="2" cy="3.5" rx="36" ry="6.5" fill="#7d9274" opacity=".18"/>'+
    '<path d="m-27-62 11-7 51 2-10 7Z" fill="#e6ecd6" stroke="#a6b298" stroke-width="1.2" stroke-linejoin="round"/>'+
    '<path d="M25-60l10-7v59L25 0Z" fill="#bcc8b5" stroke="#9aa792" stroke-width="1.1" stroke-linejoin="round"/>'+
    '<rect x="-27" y="-62" width="52" height="62" rx="3" fill="'+color+'" stroke="#a1ae95" stroke-width="1.3"/>'+
    '<rect x="-27" y="-62" width="52" height="5" rx="2" fill="#f3f5e4" opacity=".6"/>'+
    [-50,-34,-18].map(row=>[-19,-4,11].map(col=>'<rect x="'+col+'" y="'+row+'" width="8" height="9" rx="2" fill="#92b5b1" stroke="#f6f7e6" stroke-width="1.8"/>').join('')).join('')+
    '<rect x="-6" y="-8" width="12" height="8" rx="2" fill="#a28f78"/></g>'
}
function grass(sceneX:number,sceneY:number) { return '<path d="m'+sceneX+' '+sceneY+' -2-4m4 4 2-6" stroke="#9eb884" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>' }
// Only the drawing moves when two entrances are close. Routes and family saves use the actual door.
export function arrangeLandmarks(entries:readonly {id:Place;point:Point}[],scale:number){
  // On a narrow map keep a distinct touch target for every sign.
  if(scale<.52&&entries.length>=18){
    const layout=new Map<Place,Point>()
    const rows=[...entries].sort((a,b)=>a.point[1]-b.point[1])
    const columns=5,rowCount=Math.ceil(entries.length/columns)
    for(let row=0;row<rowCount;row++){
      const line=rows.slice(row*columns,(row+1)*columns).sort((a,b)=>a.point[0]-b.point[0])
      line.forEach(({id},col)=>layout.set(id,[(col+.5)*1000/line.length,(row+.55)*610/rowCount]))
    }
    return layout
  }
  const occupied:{x:number;y:number;width:number}[]=[],drawings=new Map<Place,Point>()
  const step=12/scale,height=Math.max(58/scale,77),margin=3/scale
  for(const {id,point} of entries){
    const width=Math.max(86,places[id].small.length*16+18)/scale
    let best:Point=point,bestCost=Infinity
    for(let row=-15;row<=15;row++)for(let col=-15;col<=15;col++){
      const x=Math.max(width/2+margin,Math.min(1000-width/2-margin,point[0]+col*step))
      const y=Math.max(height+margin,Math.min(610-25/scale-margin,point[1]+row*step))
      const overlap=occupied.reduce((sum,other)=>sum+Math.max(0,(width+other.width)/2+margin-Math.abs(x-other.x))*
        Math.max(0,height+20/scale-Math.abs(y-other.y)),0)
      const cost=overlap*1200+(x-point[0])**2+(y-point[1])**2
      if(cost<bestCost){bestCost=cost;best=[x,y]}
    }
    occupied.push({x:best[0],y:best[1],width});drawings.set(id,best)
  }
  return drawings
}
const shortName:Partial<Record<Place,string>>={grand:'爷奶',school:'幼儿园',bisha:'碧沙岗',ersha:'二砂',kidspark:'乐园',market:'菜场',plaza:'广场',stadium:'奥体'}
export function landmark(id:Place,point:Point,active:boolean,screenScale:number,example?:string,drawing:Point=point) {
  const {color,small}=places[id]
  const short=screenScale<.85
  const name=short?shortName[id]??small:small
  // Keep the building and its sign on the paper even at a map edge.
  const houseScale=screenScale<.52?.31/screenScale:Math.max(1,Math.min(2.3,.68/screenScale))
  const signScale=Math.max(1,1/screenScale)
  const signWidth=name.length*16+(short?4:16)
  const half=Math.max(48*houseScale,signWidth*signScale/2+4)
  const dx=Math.max(half,Math.min(1000-half,drawing[0]))-point[0]
  const roof=71*houseScale
  const dy=Math.max(roof+8,drawing[1]-8)-point[1]
  const labelY=screenScale<.52?0:point[1]+dy+30*signScale>610?-28*signScale:3
  const badgeY=Math.max(-roof+7*signScale,22*signScale-point[1]-dy)
  const badgeX=point[0]+dx+51*signScale>1000?-28:28
  const badge=example?'<g class="landmark-example" aria-hidden="true" transform="translate('+badgeX*signScale+' '+badgeY+') scale('+(signScale*.8)+')"><circle r="21" fill="#fff8e6" stroke="'+color+'" stroke-width="2"/>'+stickerAt(example,-17,-17,34)+'</g>':''
  return '<g class="map-landmark" data-pin="'+id+'" aria-label="'+places[id].name+'" transform="translate('+point.join(' ')+')">'+
    '<path d="M0 0L'+dx+' '+dy+'" stroke="#ceb998" stroke-width="4" pointer-events="none" stroke-linecap="round"/>'+
    '<circle class="door-hit" r="32" fill="transparent"/><circle class="doorstep" r="'+(active?8:5)+'" fill="'+color+'" stroke="#fff8e4" stroke-width="3"/>'+
    '<g transform="translate('+dx+' '+dy+')">'+
    '<rect class="landmark-hit" x="'+(-half-6)+'" y="'+(-roof-6)+'" width="'+(half*2+12)+'" height="'+(roof+34*signScale)+'" rx="14" fill="transparent"/>'+
    '<g class="landmark-building" transform="scale('+houseScale+')">'+
    '<ellipse cx="0" cy="2" rx="30" ry="7.5" fill="#637956" opacity=".2"/>'+
    '<ellipse cx="0" cy="0" rx="25" ry="5.5" fill="#fff6da" opacity="'+(active?'.55':'.28')+'"/>'+
    '<image x="-39" y="-71" width="78" height="76" href="'+tourURL(id)+'"/></g>'+
    badge+'<g class="landmark-sign" transform="translate(0 '+labelY+') scale('+signScale+')"><rect x="'+(-signWidth/2)+'" y="2" width="'+signWidth+'" height="25" rx="10" fill="#5b694f" opacity=".18"/><rect x="'+(-signWidth/2)+'" width="'+signWidth+'" height="25" rx="10" fill="#fffdf3" stroke="'+color+'" stroke-width="'+(active?2.4:1.5)+'"/>'+
    '<text y="18" text-anchor="middle" font-size="16" font-weight="700" fill="#253c2c">'+name+'</text></g></g></g>'
}
export function streetArtwork(nodes:Point[],walks:Point[][]) {
  const road=(stroke:string,size:number,dash='')=>streetEdges.map(([first,last])=>'<path d="M'+nodes[first].join(' ')+'L'+nodes[last].join(' ')+'" fill="none" stroke="'+stroke+'" stroke-width="'+size+'" stroke-linecap="round" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>').join('')
  const stripes=[[6,-12,-3,4],[7,0,-20,86],[8,-6,26,15],[12,-9,4,7],[1,1,17,8]].map(([index,x,y,angle])=>
    '<g transform="translate('+(nodes[index][0]+x)+' '+(nodes[index][1]+y)+') rotate('+angle+')">'+[-8,-3,2,7].map(offset=>'<rect x="'+offset+'" y="-8.5" width="3" height="17" rx="1.3" fill="#e4cda3" opacity=".92"/>').join('')+'</g>').join('')
  return '<g transform="translate(0 2.5)" opacity=".22">'+road('#6c7e5d',35)+'</g>'+
    road('#bec6a5',33)+road('#fbf4dc',27.5)+road('#fff9ea',18)+road('#d9cca6',1.7,'7 9')+stripes+
    walks.map(([start,end])=>'<path class="front-walk" d="M'+start.join(' ')+'L'+end.join(' ')+'" stroke="#b6a380" stroke-width="9.5"/><path d="M'+start.join(' ')+'L'+end.join(' ')+'" stroke="#fff3d2" stroke-width="6"/>').join('')
}
export function mapArt() {
  const trees=[[98,67,1],[124,77,.86],[306,126,.8],[330,128,.85],[104,241,1],[127,247,.72],[133,226,.8],[262,265,.85],[284,255,1],[310,265,.8],[410,188,.9],[426,195,.65],[582,184,1.05],[608,183,.87],[628,191,.75],[620,226,.75],[870,207,.95],[893,214,.8],[931,235,.75],[920,399,.95],[900,410,.8],[883,391,.76],[574,384,.8],[599,390,.69],[587,407,.7],[122,425,.8],[138,434,.65],[113,452,.8],[245,406,.77],[262,414,.62],[339,558,.83],[363,565,.72],[604,557,.82],[622,568,.7],[855,563,.86],[881,570,.79],[955,558,.83],[79,570,.82]]
  const bushes:[number,number,number,string][]=[[154,174,.82,'#f6cf71'],[278,194,.9,'#f4a7ba'],[436,246,.85,'#fff4c2'],[522,250,.8,'#f4a7ba'],[668,236,.85,'#f6cf71'],[728,358,.85,'#f4a7ba'],[158,476,.85,'#f6cf71'],[830,180,.82,'#f4a7ba'],[488,554,.8,'#f6cf71']]
  const flowers:[number,number,string][]=[[264,205,'#f2a3b7'],[365,180,'#f6c963'],[418,225,'#f2a3b7'],[524,205,'#f6c963'],[660,208,'#f2a3b7'],[560,360,'#f6c963'],[664,412,'#f2a3b7'],[86,385,'#f2a3b7'],[146,406,'#f6c963'],[866,158,'#f6c963'],[924,186,'#f2a3b7'],[220,552,'#f2a3b7'],[710,556,'#f6c963']]
  const artwork=building(314,91,.83,'#95aaa1','#efe1ba')+building(368,97,.73,'#cca081','#f5e0b9')+building(692,93,.8,'#b6aa91','#f7e7c4')+apartment(860,75,.75,'#d5ddd0')+apartment(912,71,.64,'#dbe2d4')+building(805,228,.75,'#bd9f88','#f2dfb9')+building(58,288,.8,'#9ba79b','#e9dfbe')+building(388,263,.87,'#d7a586','#f4e5c1')+building(350,282,.7,'#c19474','#e9d6ae')+apartment(839,383,.82,'#dcdfc2')+apartment(791,389,.65,'#e5dfc2')+building(589,460,.71,'#ccae83','#eee2bc')+building(168,583,.82,'#c89779','#f1deb8')+building(417,580,.7,'#c5ae83','#e4d7ac')+building(784,570,.85,'#baa18c','#edddbc')
  const pondLife='<g aria-hidden="true">'+
    '<path d="M558 205a10 7 0 1 1-4-6l4 5Z" fill="#7cb27f" stroke="#5d9165" stroke-width="1"/>'+
    '<path d="M622 232a9 6 0 1 1-3-5l3 4Z" fill="#82b882" stroke="#5d9165" stroke-width="1"/>'+
    '<path d="M590 241a8 5 0 1 1 3-4l-3 3Z" fill="#7cb27f" stroke="#5d9165" stroke-width="1"/>'+
    '<g transform="translate(556 199)"><circle r="3.4" fill="#f7b3c4"/><circle cx="-3" cy="1" r="2.6" fill="#f39cb2"/><circle cx="3" cy="1" r="2.6" fill="#f39cb2"/><circle r="1.4" fill="#ffe47a"/></g>'+
    '<g transform="translate(604 212)"><ellipse cx="0" cy="4" rx="6" ry="2" fill="#e9f8f2" opacity=".75"/><ellipse cx="0" cy="1" rx="5.5" ry="3.6" fill="#fff5d2" stroke="#d9be7c" stroke-width=".9"/><circle cx="4.5" cy="-2.2" r="2.8" fill="#fff5d2" stroke="#d9be7c" stroke-width=".9"/><path d="M7-2.2l2.6.8-2.4 1.2Z" fill="#eb9b4c"/><circle cx="5.2" cy="-2.8" r=".7" fill="#3a4338"/></g>'+
    '<g transform="translate(619 218) scale(.78)"><ellipse cx="0" cy="1" rx="5.5" ry="3.6" fill="#ffe89e" stroke="#d4aa57" stroke-width=".9"/><circle cx="-4.5" cy="-2.2" r="2.8" fill="#ffe89e" stroke="#d4aa57" stroke-width=".9"/><path d="M-7-2.2l-2.6.8 2.4 1.2Z" fill="#e5893e"/><circle cx="-5.2" cy="-2.8" r=".7" fill="#3a4338"/></g>'+
    '</g>'
  const riverBridge='<g transform="translate(49 171) rotate(18)" aria-hidden="true">'+
    '<ellipse cx="0" cy="5" rx="22" ry="6" fill="#6b9f96" opacity=".32"/>'+
    '<path d="M-21 2q21-10 42 0v9q-21-10-42 0Z" fill="#dcb98a" stroke="#9d7b52" stroke-width="1.4" stroke-linejoin="round"/>'+
    '<path d="M-19-2q19-9 38 0M-19 8q19-9 38 0" fill="none" stroke="#9d7b52" stroke-width="1.6" stroke-linecap="round"/>'+
    '<path d="M-12-5v8M0-7v8M12-5v8" stroke="#a88459" stroke-width="1.5" stroke-linecap="round"/></g>'
  return '<svg id="atlas-svg" role="img" aria-label="可点击选点的原创手绘街区示意图" viewBox="0 0 1000 610" xmlns="http://www.w3.org/2000/svg"><defs>'+
    '<radialGradient id="meadow-sun" cx="24%" cy="18%" r="86%"><stop offset="0%" stop-color="#eef5d5"/><stop offset="56%" stop-color="#dfebc7"/><stop offset="100%" stop-color="#cfe0b5"/></radialGradient>'+
    '<linearGradient id="park-lawn" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d4e6bc"/><stop offset="100%" stop-color="#c3daa9"/></linearGradient>'+
    '<linearGradient id="water-flow" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#98cfca"/><stop offset="55%" stop-color="#a8d8ca"/><stop offset="100%" stop-color="#8ec4be"/></linearGradient>'+
    '<radialGradient id="pond-glow" cx="42%" cy="35%" r="65%"><stop offset="0%" stop-color="#bfe5dc"/><stop offset="68%" stop-color="#9ccfc2"/><stop offset="100%" stop-color="#87beb3"/></radialGradient>'+
    '<pattern id="paperdots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r=".85" fill="#99a87a" opacity=".26"/><circle cx="9.5" cy="9" r=".6" fill="#fffdf2" opacity=".32"/></pattern>'+
    '<pattern id="waterlines" width="32" height="17" patternUnits="userSpaceOnUse"><path d="M3 9q5-3 11 0" fill="none" stroke="#eef9f1" stroke-width="1.5" stroke-linecap="round" opacity=".8"/></pattern>'+
    '</defs>'+
    '<rect width="1000" height="610" fill="url(#meadow-sun)"/><rect width="1000" height="610" fill="url(#paperdots)"/>'+
    '<g fill="url(#park-lawn)" stroke="#bad3a2" stroke-width="2">'+
    '<path d="M244 168q102-26 205-16 14 2 12 18l-4 94q-1 15-16 16l-198 13q-17 1-16-16l6-94q1-12 11-15Z"/>'+
    '<path d="M518 320q96-4 190 12 15 3 12 18l-16 102q-3 15-18 15H514q-14 0-14-14l3-118q0-14 15-15Z"/>'+
    '<path d="M28 358q48-34 140-20 14 2 15 16l9 104q1 15-14 17l-140 16q-15 2-16-13l-5-104q-1-10 11-16Z"/>'+
    '<path d="M804 160q80-22 156-34 14-2 14 12v94q0 14-14 17l-158 37q-15 4-15-11l5-100q1-12 12-15Z"/></g>'+
    '<path d="M-50-4Q112 14 87 113T31 240Q4 316 47 373L8 401Q-36 343-15 216T43 93Q53 35-45 43Z" fill="none" stroke="#e4dcb9" stroke-width="16" stroke-linejoin="round"/>'+
    '<path d="M-50-4Q112 14 87 113T31 240Q4 316 47 373L8 401Q-36 343-15 216T43 93Q53 35-45 43Z" fill="url(#water-flow)" stroke="#c2dfc9" stroke-width="6"/>'+
    '<path d="M-50-4Q112 14 87 113T31 240Q4 316 47 373L8 401Q-36 343-15 216T43 93Q53 35-45 43Z" fill="url(#waterlines)" opacity=".65"/>'+
    '<path d="M530 204q49-47 117-15 46 21 8 48-18 17-70 13-61 9-62-15t7-31Z" fill="none" stroke="#e8dfbc" stroke-width="14" stroke-linejoin="round"/>'+
    '<path d="M530 204q49-47 117-15 46 21 8 48-18 17-70 13-61 9-62-15t7-31Z" fill="url(#pond-glow)" stroke="#cae2c6" stroke-width="5"/>'+
    '<path d="M530 204q49-47 117-15 46 21 8 48-18 17-70 13-61 9-62-15t7-31Z" fill="url(#waterlines)"/>'+
    pondLife+riverBridge+
    Array.from({length:76},(_,index)=>grass((index*137+23)%980,(index*73+31)%594)).join('')+
    '<g fill="none" stroke-linecap="round"><path d="M293 178q40 37 83 15t69 22" stroke="#d5c49b" stroke-width="10"/><path d="M293 178q40 37 83 15t69 22" stroke="#f5ead0" stroke-width="6.5"/><path d="M542 349q36 59 72 49t81-33" stroke="#d5c49b" stroke-width="10"/><path d="M542 349q36 59 72 49t81-33" stroke="#f5ead0" stroke-width="6.5"/></g>'+
    flowers.map(([fx,fy,color])=>flowerCluster(fx,fy,color)).join('')+
    bushes.map(([bx,by,scale,color])=>bush(bx,by,scale,color)).join('')+
    artwork+trees.map(([sceneX,sceneY,scale],index)=>tree(sceneX,sceneY,scale,index)).join('')+
    '<g class="scenery-labels" fill="#5e795e" font-family="Microsoft YaHei,sans-serif" font-size="13" font-weight="600" letter-spacing="3" opacity=".86"><text x="297" y="224">四季花园</text><text x="556" y="238" fill="#4f7c73" font-size="12">月牙池</text><text x="805" y="462" transform="rotate(-2 805 462)">风铃街</text></g>'+
    '<g id="street-lines" fill="none" stroke-linecap="round"></g><g id="game-trail"></g><g id="map-pins"></g><g id="map-child" pointer-events="none"></g><g id="junction-handles"></g></svg>'
}
