import { placeEmoji } from './town-games'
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
}
export function icon(name: string, size=20) {
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(drawings[name]||drawings.star)+'</svg>'
}
export function child(held?:'bear'|'basket'|null) {
  const height = spriteHeight(90,walkingFigure)
  return '<ellipse cx="35" cy="91" rx="18" ry="3" fill="#393122" opacity=".19"/>'+
    '<image href="'+actorImage()+'" x="'+(35-height/2)+'" y="'+(91-height*walkingFigure.sole)+'" width="'+height+'" height="'+height+'" preserveAspectRatio="xMidYMid meet"/>'+
    (held?stickerAt(held,39,44,23):'')
}
export const avatarIcon = (size=66,held?:'bear'|'basket'|null) => '<svg viewBox="0 0 70 95" width="'+size*.74+'" height="'+size+'" overflow="visible" aria-hidden="true">'+child(held)+'</svg>'
export function marker(id: Place, active: boolean, done: boolean) {
  const {color,name}=places[id], labelWidth=name.length*15+22
  return '<ellipse cy="1" rx="15" ry="5" fill="#526653" opacity=".22"/>'+(active?'<ellipse cy="1" rx="24" ry="9" fill="none" stroke="'+color+'" stroke-width="2" stroke-dasharray="3 4"/>':'')+'<path d="M-19-28a19 19 0 1 1 38 0c0 12-12 19-19 29-7-10-19-17-19-29Z" fill="'+color+'" stroke="#fffcf2" stroke-width="3"/><g color="#fffdf2" transform="translate(-10 -39)">'+icon(id,20)+'</g>'+(done?'<circle cx="15" cy="-43" r="7" fill="#3b694e" stroke="#fff" stroke-width="2"/><path d="m12-43 2 2 4-5" fill="none" stroke="white" stroke-width="1.5"/>':'')+'<rect x="'+(-labelWidth/2)+'" y="6" width="'+labelWidth+'" height="22" rx="9" fill="#fffaf0" stroke="#c6c5a4" stroke-width="1.2"/><text text-anchor="middle" y="21" font-family="Microsoft YaHei,sans-serif" fill="#374b3c" font-weight="700" font-size="13">'+name+'</text>'
}
function tree(sceneX:number,sceneY:number,scale=1,variant=0) {
  const palette=['#93b787','#a0bd82','#7ca38a','#b1c585']
  return '<g transform="translate('+sceneX+' '+sceneY+') scale('+scale+')"><ellipse cx="3" cy="5" rx="12" ry="4.2" fill="#738f73" opacity=".2"/><path d="M0 6v-24" stroke="#8f8462" stroke-width="3" stroke-linecap="round"/><path d="M-10-8q-8-5-2-13 0-8 8-8 7-8 12 0 10 2 7 11 3 10-9 11Z" fill="'+palette[variant%4]+'" stroke="#6e9373" stroke-width="1.4"/><path d="m-4-22 3-3m4 6 3-3" stroke="#cfdbac" stroke-linecap="round" stroke-width="2"/></g>'
}
function building(sceneX:number,sceneY:number,scale:number,roof:string,wall:string,kind=0) {
  const awning=kind===2?'<path d="m-25-20 51 0 6 9h-62Z" fill="#fbefca" stroke="#7d816a"/><path d="m-17-20-3 9m15-9-1 9m14-9 1 9m12-9 3 9" stroke="'+roof+'" stroke-width="6"/>':''
  return '<g transform="translate('+sceneX+' '+sceneY+') scale('+scale+')"><ellipse cy="3" rx="35" ry="7" fill="#819573" opacity=".22"/><path d="M-27-31h53V0h-53Z" fill="'+wall+'" stroke="#948d71" stroke-width="1.4"/><path d="M26-31 34-38V-6l-8 6Z" fill="#c3b99a"/><path d="m-31-29 10-20h47l9 18-6 3Z" fill="'+roof+'" stroke="#92836c" stroke-width="1.5"/><path d="m-23-34 5-9m3 9 5-9m3 9 5-9m4 9 5-9m4 9 5-9" stroke="#fff" opacity=".28" stroke-width="2"/><path d="M-7 0v-16q5-6 11 0V0" fill="#957f68"/><g fill="#a7c5bd" stroke="#f5efdc" stroke-width="2"><path d="M-22-21h9v10h-9zm33 0h9v10h-9Z"/></g>'+awning+'</g>'
}
function apartment(sceneX:number,sceneY:number,scale:number,color:string) {
  return '<g transform="translate('+sceneX+' '+sceneY+') scale('+scale+')"><ellipse cy="3" rx="36" ry="6" fill="#899d81" opacity=".22"/><path d="m-28-63 12-8 53 2-11 8Z" fill="#dae1c9" stroke="#9da98d"/><path d="M26-61l11-8v60L26 0Z" fill="#abbba9"/><path d="M-28-63h54V0h-54Z" fill="'+color+'" stroke="#97a38a"/>'+[-50,-34,-18].map(row=>[-20,-5,10].map(col=>'<rect x="'+col+'" y="'+row+'" width="8" height="9" rx="1" fill="#8eada9" stroke="#edf0d7" stroke-width="2"/>').join('')).join('')+'</g>'
}
function grass(sceneX:number,sceneY:number) { return '<path d="m'+sceneX+' '+sceneY+' -2-4m4 4 2-6" stroke="#a6bd8c" stroke-width="1.7" stroke-linecap="round"/>' }
// Only the drawing moves when two entrances are close. Routes and family saves use the actual door.
export function arrangeLandmarks(entries:readonly {id:Place;point:Point}[],scale:number){
  const occupied:{x:number;y:number;width:number}[]=[],drawings=new Map<Place,Point>()
  const step=(scale<.52?14:24)/scale,height=scale<.52?31/scale:Math.max(62/scale,78),margin=(scale<.52?2:4)/scale
  for(const {id,point} of entries){
    const width=Math.max(scale<.52?42:83,places[id].small.length*16+18)/scale
    let best:Point=point,bestCost=Infinity
    for(let row=-8;row<=8;row++)for(let col=-8;col<=8;col++){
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
export function landmark(id:Place,point:Point,active:boolean,screenScale:number,example?:string,drawing:Point=point) {
  const {color,small:name}=places[id]
  const buildings:Partial<Record<Place,()=>string>>={
    home:()=>building(0,0,1.13,'#d88c68','#f3d9ab'),
    school:()=>building(0,0,1.26,'#dfa859','#f5dda6')+'<path d="M1-60v-16l17 4-17 5" fill="#e58267" stroke="#9c7556" stroke-width="2"/>',
    grand:()=>building(0,0,1.09,'#b59bae','#eee2cb'),
    mall:()=>building(0,0,1.2,'#83aab1','#dfded0',2),
    market:()=>building(-22,-3,.78,'#a6b777','#f4e4bd',2)+building(12,1,.92,'#9ab172','#ede0b5',2),
    hospital:()=>building(0,0,1.08,'#88b8ae','#f4e5c9')+'<path d="M-8-39h5v-5h6v5h5v6H3v5h-6v-5h-5z" fill="#be6654"/>',
    restaurant:()=>building(0,0,1.04,'#bc8164','#f3d1a5',2)+'<path d="M-32-29h62l5 12h-72z" fill="#bb6557"/><path d="m-19-28-4 10m20-10-1 10m19-10 3 10" stroke="#f5deb4" stroke-width="6"/>',
    plaza:()=>'<ellipse cy="-6" rx="38" ry="11" fill="#abc9ad"/><ellipse cy="-12" rx="28" ry="8" fill="#81b7bd"/><path d="M-20-15q8-30 17 0M0-15v-33m3 33q9-29 18-4" fill="none" stroke="#71aebb" stroke-width="4"/><path d="m14-52 11-10 8 15-13 7z" fill="#eca863"/><path d="M20-40q-11 6-6 13" fill="none" stroke="#937652" stroke-width="2"/>',
    bisha:()=>'<ellipse cy="-4" rx="37" ry="8" fill="#b5c78e"/><path d="M-4-4 0-49m-1 28-13-11m15 8 15-12" fill="none" stroke="#937156" stroke-width="6"/><g fill="#dea1ad" stroke="#c58b99" stroke-width="2"><circle cx="-16" cy="-37" r="14"/><circle cx="0" cy="-49" r="17"/><circle cx="18" cy="-38" r="14"/></g><g fill="#f9d5cc"><circle cx="-19" cy="-41" r="5"/><circle cx="4" cy="-51" r="6"/><circle cx="18" cy="-35" r="4"/></g>',
    ersha:()=>'<g stroke="#966850" stroke-width="2"><path d="M-30-5v-25l16-12v10l17-11v12l18-12v38z" fill="#c58369"/><path d="m22-7 3-53h9l2 53z" fill="#b37661"/></g><path d="M-23-23h8v9h-8zm17 0h8v9h-8zm17 0h7v9h-7z" fill="#adcccb"/>',
    kidspark:()=>'<ellipse cy="-5" rx="39" ry="9" fill="#d9c995"/><path d="M-21-9v-29h22v30" fill="#e7bd75" stroke="#a78455" stroke-width="2"/><path d="m-27-38 17-18 17 18z" fill="#cc8267"/><path d="M1-29q13 0 16 12t18 10" fill="none" stroke="#77a9a4" stroke-width="8"/><path d="M-27-6v-24m-6 24v-24m0 6h7m-7 8h7" fill="none" stroke="#99825c" stroke-width="3"/>'
  }
  // Keep the building and its sign on the paper even at a map edge.
  const houseScale=screenScale<.52?.41/screenScale:Math.max(1,Math.min(2.3,.68/screenScale))
  const signScale=Math.max(1,1/screenScale)
  const signWidth=name.length*16+16
  const half=Math.max(48*houseScale,signWidth*signScale/2+4)
  const dx=Math.max(half,Math.min(1000-half,drawing[0]))-point[0]
  const roof=(id==='school'?77:58)*houseScale
  const dy=Math.max(roof+8,drawing[1]-8)-point[1]
  const labelY=point[1]+dy+30*signScale>610?-28*signScale:3
  const badgeY=Math.max(-roof+7*signScale,22*signScale-point[1]-dy)
  const badgeX=point[0]+dx+65*signScale>1000?-35:35
  const badge=example?'<g class="landmark-example" aria-hidden="true" transform="translate('+badgeX*signScale+' '+badgeY+') scale('+signScale+')"><circle r="21" fill="#fff8e6" stroke="'+color+'" stroke-width="2"/>'+stickerAt(example,-17,-17,34)+'</g>':''
  return '<g class="map-landmark" data-pin="'+id+'" aria-label="'+places[id].name+'" transform="translate('+point.join(' ')+')">'+
    '<path d="M0 0L'+dx+' '+dy+'" stroke="#ceb998" stroke-width="6" stroke-linecap="round"/>'+
    '<circle class="doorstep" r="'+(active?8:5)+'" fill="'+color+'" stroke="#fff8e4" stroke-width="3"/>'+
    '<g transform="translate('+dx+' '+dy+')"><g class="landmark-building" transform="scale('+houseScale+')">'+(buildings[id]?.()??'<ellipse cy="-5" rx="34" ry="10" fill="'+color+'" opacity=".23"/><text y="-9" text-anchor="middle" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif" font-size="54">'+placeEmoji[id]+'</text>')+'</g>'+
    badge+'<g class="landmark-sign" transform="translate(0 '+labelY+') scale('+signScale+')"><rect x="'+(-signWidth/2)+'" width="'+signWidth+'" height="25" rx="9" fill="#fffbed" stroke="'+color+'" stroke-width="'+(active?2.4:1.4)+'"/>'+
    '<text y="18" text-anchor="middle" font-size="16" font-weight="700" fill="#253c2c">'+name+'</text></g></g></g>'
}
export function streetArtwork(nodes:Point[],walks:Point[][]) {
  const road=(stroke:string,size:number,dash='')=>streetEdges.map(([first,last])=>'<path d="M'+nodes[first].join(' ')+'L'+nodes[last].join(' ')+'" fill="none" stroke="'+stroke+'" stroke-width="'+size+'" stroke-linecap="round" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>').join('')
  const stripes=[[6,-12,-3,4],[7,0,-20,86],[8,-6,26,15],[12,-9,4,7],[1,1,17,8]].map(([index,x,y,angle])=>
    '<g transform="translate('+(nodes[index][0]+x)+' '+(nodes[index][1]+y)+') rotate('+angle+')">'+[-8,-3,2,7].map(offset=>'<rect x="'+offset+'" y="-8" width="2.8" height="16" rx="1" fill="#e5cfaa"/>').join('')+'</g>').join('')
  return road('#bdc3a7',32)+road('#faf3d9',28)+road('#d8cda9',1.6,'7 9')+stripes+
    walks.map(([start,end])=>'<path class="front-walk" d="M'+start.join(' ')+'L'+end.join(' ')+'" stroke="#aa9978" stroke-width="9"/><path d="M'+start.join(' ')+'L'+end.join(' ')+'" stroke="#fff1cd" stroke-width="6"/>').join('')
}
export function mapArt() {
  const trees=[[98,67,1],[124,77,.86],[306,126,.8],[330,128,.85],[104,241,1],[127,247,.72],[133,226,.8],[262,265,.85],[284,255,1],[310,265,.8],[410,188,.9],[426,195,.65],[582,184,1.05],[608,183,.87],[628,191,.75],[620,226,.75],[870,207,.95],[893,214,.8],[931,235,.75],[920,399,.95],[900,410,.8],[883,391,.76],[574,384,.8],[599,390,.69],[587,407,.7],[122,425,.8],[138,434,.65],[113,452,.8],[245,406,.77],[262,414,.62],[339,558,.83],[363,565,.72],[604,557,.82],[622,568,.7],[855,563,.86],[881,570,.79],[955,558,.83],[79,570,.82]]
  const artwork=building(314,91,.83,'#95aaa1','#efe1ba')+building(368,97,.73,'#cca081','#f5e0b9')+building(692,93,.8,'#b6aa91','#f7e7c4')+apartment(860,75,.75,'#d5ddd0')+apartment(912,71,.64,'#dbe2d4')+building(805,228,.75,'#bd9f88','#f2dfb9')+building(58,288,.8,'#9ba79b','#e9dfbe')+building(388,263,.87,'#d7a586','#f4e5c1')+building(350,282,.7,'#c19474','#e9d6ae')+apartment(839,383,.82,'#dcdfc2')+apartment(791,389,.65,'#e5dfc2')+building(589,460,.71,'#ccae83','#eee2bc')+building(168,583,.82,'#c89779','#f1deb8')+building(417,580,.7,'#c5ae83','#e4d7ac')+building(784,570,.85,'#baa18c','#edddbc')
  return '<svg id="atlas-svg" role="img" aria-label="可点击选点的原创手绘街区示意图" viewBox="0 0 1000 610" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="paperdots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".8" fill="#a3ae84" opacity=".3"/></pattern><pattern id="waterlines" width="32" height="17" patternUnits="userSpaceOnUse"><path d="M3 9q5-3 11 0" fill="none" stroke="#e4f3df" stroke-width="1.5"/></pattern></defs><rect width="1000" height="610" fill="#dfebc9"/><rect width="1000" height="610" fill="url(#paperdots)"/><path d="M-50-4Q112 14 87 113T31 240Q4 316 47 373L8 401Q-36 343-15 216T43 93Q53 35-45 43Z" fill="#a5cebd" stroke="#b8d9bd" stroke-width="8"/><path d="M530 204q49-47 117-15 46 21 8 48-18 17-70 13-61 9-62-15t7-31Z" fill="#a5cdbb" stroke="#c5dcad" stroke-width="8"/><path d="M530 204q49-47 117-15 46 21 8 48-18 17-70 13-61 9-62-15t7-31Z" fill="url(#waterlines)"/><g fill="#cddfb8" stroke="#c1d7ad" stroke-width="2"><path d="M239 170 454 149 452 277 229 292Z"/><path d="m507 321 211 13-21 129-194 0Z"/><path d="M23 359q40-30 150-21l12 132-155 18Z"/><path d="m800 163 170-37v116l-179 42Z"/></g>'+Array.from({length:80},(unused,index)=>grass((index*137+23)%980,(index*73+31)%594)).join('')+'<g fill="none" stroke="#e5d5aa" stroke-width="7" stroke-linecap="round"><path d="M293 178q40 37 83 15t69 22"/><path d="M542 349q36 59 72 49t81-33"/></g>'+artwork+trees.map(([sceneX,sceneY,scale],index)=>tree(sceneX,sceneY,scale,index)).join('')+'<g class="scenery-labels" fill="#687e69" font-family="Microsoft YaHei,sans-serif" font-size="13" letter-spacing="3"><text x="297" y="224">四季花园</text><text x="554" y="235" fill="#658e82" font-size="12">月牙池</text><text x="805" y="462" transform="rotate(-2 805 462)">风铃街</text></g><g id="street-lines" fill="none" stroke-linecap="round"></g><g id="game-trail"></g><g id="map-pins"></g><g id="map-child" pointer-events="none"></g><g id="junction-handles"></g></svg>'
}
