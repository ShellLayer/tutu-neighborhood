import { columns, sheet, woodBlock, type Drawing } from './creations'
import { attractions } from './indoors'
import { extras } from './pastimes'
import type { Memories, Place } from './state'
import { stickerAt } from './stickers'

const ink='#856d52'
const outline=(color:string,width:number)=>`stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`
const path=(shape:string,fill:string,edge='none',width=2)=>`<path d="${shape}" fill="${fill}" ${outline(edge,width)}/>`
const line=(shape:string,color:string,width=2)=>path(shape,'none',color,width)
const box=(left:number,top:number,width:number,height:number,radius:number,fill:string,edge='none',pen=2)=>`<rect x="${left}" y="${top}" width="${width}" height="${height}" rx="${radius}" fill="${fill}" ${outline(edge,pen)}/>`
const oval=(left:number,top:number,radiusX:number,radiusY:number,fill:string,edge='none',pen=2)=>`<ellipse cx="${left}" cy="${top}" rx="${radiusX}" ry="${radiusY}" fill="${fill}" ${outline(edge,pen)}/>`
const group=(left:number,top:number,scale:number,content:string,tilt=0)=>`<g transform="translate(${left} ${top}) scale(${scale}) rotate(${tilt})">${content}</g>`
const repeat=(count:number,draw:(index:number)=>string)=>Array.from({length:count},(unused,index)=>draw(index)).join('')
const shade=(left:number,top:number,rx:number,ry:number)=>oval(left,top,rx,ry,'url(#shade)')
const light=(shape:string,opacity:number)=>`<g opacity="${opacity}">${path(shape,'#fff4ce')}</g>`
const swatches=['#dc9275','#e5b86f','#8fb7a3','#91b8c5','#c3a3bc']
function defs(wall:string,base:string,floor:string) {
  return `<defs>
  <linearGradient id="wall" x2=".82" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="${wall}"/><stop offset="1" stop-color="${base}"/></linearGradient>
  <linearGradient id="floor" x2="0" y2="1"><stop stop-color="${floor}"/><stop offset="1" stop-color="#ffedcc"/></linearGradient>
  <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#9dcdd3"/><stop offset="1" stop-color="#e9efcf"/></linearGradient>
  <linearGradient id="water" x2="0" y2="1"><stop stop-color="#d5efdf"/><stop offset=".52" stop-color="#91ccc2"/><stop offset="1" stop-color="#70aba8"/></linearGradient>
  <linearGradient id="timber" x2=".12" y2="1"><stop stop-color="#e9bd87"/><stop offset="1" stop-color="#bc8a63"/></linearGradient>
  <radialGradient id="shade"><stop stop-color="#735e50" stop-opacity=".24"/><stop offset="1" stop-color="#694f44" stop-opacity="0"/></radialGradient>
  <pattern id="paper" width="55" height="37" patternUnits="userSpaceOnUse"><path d="m3 7 2-1m19 5 2 1m21 15 3 0M13 30h2" stroke="#826c51" opacity=".16" stroke-width=".8"/><circle cx="35" cy="4" r=".9" fill="#fff7d9" opacity=".65"/></pattern>
  <pattern id="gingham" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M3.5 0v14M0 3.5h14" stroke="#fff3cc" opacity=".4" stroke-width="5"/></pattern>
  <pattern id="weave" width="8" height="7" patternUnits="userSpaceOnUse"><path d="M1 1h4m-2 3h4" fill="none" stroke="#f3dfb6" stroke-width="1.1" opacity=".48"/></pattern>
  </defs>`
}
function floorBoards(horizon:number,stone=false) {
  const planks=repeat(4,index=>{
    const top=horizon+14+index*33+index*index*4
    return line(`M0 ${top}Q415 ${top-2} 900 ${top}`,stone?'#c0b49c':'#c79f78',1.4)+repeat(6,col=>{
      const left=col*185+(index%2)*84-95
      return line(`M${left} ${top}l${(left-450)*.058} ${37+index*6}`,stone?'#c0b49c':'#c79f78',1.1)
    })
  })
  return box(0,horizon,900,500-horizon,0,'url(#floor)')+`<g opacity=".48">${planks}</g>`
}
function cloud(left:number,top:number,size:number){
  return group(left,top,size,path('M0 7Q2-1 12 0q9-17 22-8 8-3 13 6 10 0 12 9Z','#fff7dd'))
}
function sprig(left:number,top:number,scale:number,color='#76a18b') {
  return group(left,top,scale,line('M0 0q1-23 15-53m-12 36-16-15m20 4 17-9','#78917a',2.3)+path('M-10-24q-17-1-16-16 17-3 20 13ZM5-22Q6-42-8-48q-5 18 11 29ZM9-36q-3-22 10-29 7 18-8 30Zm2 6q9-18 25-16-1 15-24 19Z',color))
}
function pot(left:number,top:number,scale:number) {
  return group(left,top,scale,shade(1,1,24,6)+sprig(-2,-23,.72)+sprig(4,-23,.64,'#a1b57d')+path('M-17-27H18l-4 23q-14 7-26 0Z','#d68f73',ink)+box(-19,-30,39,8,3,'#e8a283',ink)+line('m-8-19 2 12','#edbb98',2.4))
}
function vista(left:number,top:number,width:number,height:number,curtains=false){
  const sky=box(0,0,width,height,18,'url(#sky)')+oval(width*.72,29,16,16,'#f8d987')+cloud(8,27,.6)+cloud(width*.52,51,.48)+path(`M0 ${height*.73}q29-26 52-9 30-35 64-13 18-14 42-6 19-8 45 5V${height}H0Z`,'#a4c2a2')+repeat(4,index=>group(9+index*37,height-6,.6+index%2*.1,box(-9,-28,29,28,1,'#e1cfa4')+path('m-14-28 13-13 26 9-3 6Z',index%2?'#aaa999':'#c99578')+box(-3,-19,6,8,1,'#94ada4')))+path(`M0 ${height-9}q40-11 76-3t80-3l80 7v12H0Z`,'#93ae87')
  const cut=`<clipPath id="panew"><rect width="${width}" height="${height}" rx="17"/></clipPath>`
  let fabric=''
  if(curtains)fabric=path(`M-9-11h${width*.34}q-2 28-29 58l-9 61-22 4Z`,'#df9e7e',ink)+path(`M${width+8}-10h-${width*.29}q3 29 24 57l10 59 20 4Z`,'#df9e7e',ink)+line(`M0-6q10 25 3 47m15-48q1 25-9 43M${width-4} 2q-10 23-3 39`,'#edc3a0',3)
  return group(left,top,1,box(-9,-8,width+18,height+19,23,'#d6aa79',ink,3)+box(-4,-3,width+8,height+8,20,'#fff0c9')+cut+`<g clip-path="url(#panew)">${sky}</g>`+line(`M${width*.5} 2v${height-3}M3 ${height*.50}h${width-6}`,'#fff2d5',5)+box(-13,height,width+26,9,4,'#deb47f',ink)+fabric)
}
function pendant(left:number,drop:number,shadeColor:string){
  return group(left,0,1,line(`M0 0v${drop}`,'#8e7859',2.7)+oval(0,drop+12,7,8,'#ffe6a7')+path(`M-23 ${drop+12}q5-21 17-21h12q14 3 17 21Z`,shadeColor,ink)+line(`M-20 ${drop+12}h40`,'#f9d699',3))
}
function frameArt(left:number,top:number,size:number,art:string,tilt=0){
  return group(left,top,1,box(2,3,size,size,4,'#baa183')+box(0,0,size,size,4,'#c39d74',ink)+box(5,5,size-10,size-10,2,'#fff2cf')+stickerAt(art,8,8,size-16),tilt)
}
function carpet(left:number,top:number,rx:number,ry:number,color:string) {
  return shade(left,top+1,rx+15,ry+7)+oval(left,top,rx,ry,color,'#bfa78c',2)+oval(left,top,rx-7,ry-3,'none','#f6dfb9',2)+oval(left,top,rx-15,ry-6,'url(#weave)')+
    `<ellipse cx="${left}" cy="${top}" rx="${rx-20}" ry="${ry-8}" fill="none" stroke="#fff2d2" stroke-width="1.4" stroke-dasharray="5 5"/>`
}
function bunting(left:number,top:number,length:number) {
  return group(left,top,1,line(`M0 0q${length/2} 42 ${length} 1`,'#997e62',2)+repeat(9,index=>{
    const fraction=(index+.5)/9,drop=84*fraction*(1-fraction)
    return path(`m${length*fraction-8} ${drop-2} 17 1-7 17Z`,swatches[index%5],'#997e62',.8)
  }))
}
function neighbor(left:number,top:number,scale:number,kind:'grandma'|'grandpa'|'seller'|'teacher'){
  const elder=kind.startsWith('grand'),hair=elder?'#c3bdb0':'#705747',coat={grandma:'#b88a9d',grandpa:'#85a796',seller:'#91ad79',teacher:'#e6ac65'}[kind]
  const apron=kind==='seller'||kind==='grandma'?path('m-16-52 7 1 6 10 10 0 5-12 7 1-3 29 6 10q-20 7-42-1l7-15Z',kind==='seller'?'#e3bd7e':'#ebc7a5',ink,1.7)+path('M-7-33H9q0 12-8 12t-8-12Z','#d89578',ink,1.3):''
  return group(left,top,scale,shade(2,5,34,7)+path('m-15-19 13 0-2 21-8 1-5-3Zm20 0h13l4 19-10 2Z','#687c77',ink)+oval(-11,2,9,4,'#926f56',ink)+oval(16,2,9,4,'#926f56',ink)+path('M-16-54q-10 5-15 23-2 7 4 9 6 0 12-17m32-13q8 10 14 8l5-6q7-2 6 5-4 14-17 12l-11-8','#eabe9e',ink)+path('M-15-55q11-9 30-1 7 12 12 36-20 10-48 0 0-21 6-35Z',coat,ink)+apron+(kind==='grandma'?oval(15,-100,13,12,hair,ink):'')+oval(0,-76,25,28,'#f3caab',ink)+path('M-25-75q-1-31 24-32 26-1 27 28-15 0-22-13-6 11-16 11l2-8q-5 11-15 14Z',hair,ink)+oval(-17,-71,5,3,'#e7a792')+oval(17,-71,5,3,'#e7a792')+oval(-9,-76,2,2.3,'#615042')+oval(9,-76,2,2.3,'#615042')+(kind==='grandpa'?oval(-9,-76,7,5,'none','#766657',1.6)+oval(9,-76,7,5,'none','#766657',1.6)+line('M-2-76h4','#766657',1.6):'')+line('M-5-66q5 5 11-1','#925e50',2.1)+(kind==='seller'?path('M-23-95q9-18 30-14 15 3 19 17l-4 3-16-6-26 5Z','#d8a66d',ink):''))
}
function home() {
  return box(0,0,900,500,0,'url(#wall)')+repeat(23,index=>line(`M${index*43} 0v270`,'#efd1a6',1.5))+vista(356,40,175,120,true)+pendant(713,31,'#98b398')+
    path('M0 216q184 3 360-1t540 0v66H0Z','#b9c4a5')+repeat(27,index=>line(`M${index*35} 221v55`,'#a2b69c',2))+box(0,214,900,8,2,'#e7d7b0')+floorBoards(275)+
    light('M362 169h70L291 450H65Z',.30)+light('M439 169h72l-78 282H321Z',.25)+carpet(468,406,205,46,'#bdcead')+
    group(45,72,1,box(4,5,76,153,28,'#ddae8b')+box(0,0,76,151,28,'#f4ddbb','#b29a77',3)+box(9,8,58,116,22,'#e9caaa')+line('M11 62h54','#b89b75',4)+path('M25 58V37q10-6 21 1l2 21Z','#d99b76',ink)+box(25,93,26,19,4,'#a4b7a1',ink)+line('m31 93 3-7h7l4 7',ink,2))+
    frameArt(193,56,48,'bear',-4)+frameArt(262,72,39,'draw',4)+
    group(62,234,1,shade(100,59,111,12)+path('M8 11h191v44q-91 12-187-1Z','url(#timber)',ink)+box(0,4,204,16,7,'#d5a97b',ink)+box(3,-1,198,13,6,'#a0b8a3',ink)+line('M21 51v15m162-15v15',ink,5)+path('M91 24h83v23H91Z','#ae805f',ink)+line('M110 36h41','#e1bd90',3))+
    group(566,184,1,shade(112,99,138,12)+path('m17 81-6 25m187-24 5 25', '#766a58',ink,6)+box(9,-17,195,91,33,'#81a794','#698873',3)+box(19,-7,84,62,22,'#a6bfa3','#789883')+box(109,-7,84,62,22,'#a6bfa3','#789883')+box(-4,41,219,46,16,'#91ae95','#718e78',3)+box(-9,24,32,51,14,'#a9c3a7','#718e78')+box(188,24,31,50,14,'#a9c3a7','#718e78')+path('m35 15 35-10 10 31-36 10Z','#e6b46e',ink)+path('m135 7 35 6-5 32-33-6Z','#dda28b',ink)+path('m132 48 46 1-5 46-43-1Z','#e7c395',ink)+path('m132 48 46 1-5 46-43-1Z','url(#gingham)'))+
    pot(836,281,1.23)+sprig(15,496,1.35,'#9faf89')+sprig(870,508,1.4,'#a0b79b')
}
function school() {
  const sky=box(0,0,900,500,0,'url(#sky)')+oval(780,60,29,29,'#f6d581')+cloud(56,48,1.15)+cloud(270,27,.72)+cloud(574,42,.91)+cloud(840,103,.68)
  const hills=path('M0 165q62-81 145-34 53-89 151-38 81-41 139 17 97-62 171-14 83-65 170-9 66-10 124 25v132H0Z','#b4cdac')+path('M0 196q99-71 170-28 97-55 184-13 101-63 203-5 153-64 257-25 42-11 86 2v120H0Z','#9cbda2')
  const parkTree=(left:number,top:number,size:number)=>group(left,top,size,path('M-10 5q7-46 0-91l15 1q-3 43 7 88Z','#b3916c',ink)+path('M-61-82q-31-28-3-52-2-38 37-38 25-37 56-11 43-6 46 31 39 24 13 49-2 28-34 28-33 16-58-3-30 6-57-4Z','#8fb99b','#749a80',3)+line('m-30-136 10-7m49 35 8-5m-3-40 6-3','#c0d6a3',3))
  return sky+hills+parkTree(18,254,.9)+parkTree(879,247,.78)+box(0,218,900,93,0,'#aabd8a')+repeat(33,index=>path(`m${index*29-10} 277v-66l6-8 7 8v66Z`,'#eece9a','#c1a880',1.2))+box(0,225,900,8,1,'#e7bc87')+floorBoards(283,true)+light('M700 283h130l-67 217H562Z',.19)+carpet(384,412,146,36,'#c6d2a9')+bunting(108,38,543)+
    group(114,88,1,shade(95,210,103,12)+line('M27 209 61 57m81 1 40 150m-132-52h108','#a78661',7)+box(32,32,124,124,7,'#cc9f6e',ink,3)+box(39,38,110,110,4,'#fff2cf','#c2b292')+stickerAt('draw',54,46,84,-8)+box(20,152,149,11,4,'#d5a575',ink)+repeat(4,index=>box(41+index*20,138,14,17,4,swatches[index],ink,1.3)))+
    neighbor(364,284,.94,'teacher')+
    group(515,110,1,shade(155,183,155,13)+path('M24 169 70 52h63l-8 14H82L42 179Z','#8bb7ab',ink,3)+line('m54 109 17-1m-25 22 20-1m-26 22 18-1','#f6d28d',6)+path('m55 54 9-42 75 0 8 41Z','#85b6a7',ink,3)+path('m55 18 44-22 47 20-4 9-84 0Z','#dc9777',ink,3)+line('M70 28v26m57-26v24','#ffdda4',5)+path('M105 57q24-11 36 5c16 36 48 89 105 91l21-1 2 22c-67 9-111-23-146-92l-18 1Z','#edb44d',ink,3)+line('M130 66q47 94 126 95','#ffdb81',6))+
    repeat(7,index=>group(47+index*121,462+(index%2)*17,.48,sprig(0,5,.5,'#a1b284')+oval(0,-17,6,5,swatches[index%5])))
}
function grand(fridge:boolean,meal:string,pinned:Drawing|null) {
  return box(0,0,900,500,0,'url(#wall)')+vista(77,31,160,99,true)+pendant(697,40,'#ddb077')+
    box(0,147,900,126,0,'#c4d6be')+repeat(27,index=>line(`M${index*35} 148v128`,'#e7ecd4',2))+repeat(4,index=>line(`M0 ${148+index*34}h900`,'#e7ecd4',2))+
    floorBoards(276)+light('M70 278h138l81 215H21Z',.23)+carpet(471,411,153,36,'#d7ad97')+
    group(42,204,1,shade(140,86,160,13)+box(3,7,254,80,5,'#99b8a4',ink,3)+box(13,22,104,55,5,'#a9c4af','#7d9d87')+box(125,22,118,55,5,'#a9c4af','#7d9d87')+line('M95 40h11m31 0h12','#a87d57',4)+box(-3,0,268,14,5,'#f3d9aa',ink,3)+path('M49-24h83q-5 21-17 24H67q-12-2-18-24Z','#cd8773',ink,3)+oval(90,-24,43,7,'#edc19b',ink)+line('M77-30q12-12 26 0m-68 8h13m85 0h12',ink,4)+line('M74-40q-8-8 1-19m24 17q10-10 1-19','#fff5dc',3))+
    neighbor(323,281,1.04,'grandma')+
    group(408,115,1,shade(52,177,70,11)+box(3,3,120,169,15,'#91afa4',ink,3)+box(0,0,113,165,15,'#b3d0bd',ink,3)+line('M3 68h105','#759b8e',3)+line('M14 23v23m0 35v26','#f3e1bc',6)+oval(87,20,5,5,'#de9576',ink,1.3)+(pinned?sheet(pinned,'x="29" y="27" width="73" height="44" transform="rotate(-4 65 49)"')+oval(65,28,3.5,3.5,'#db806b',ink,1):fridge?stickerAt('draw',44,26,48,7):path('m75 42 6-5 5 5-6 7Z','#e8bc7d',ink,1.2)))+
    frameArt(563,45,45,'home',-3)+neighbor(762,259,.99,'grandpa')+
    group(677,240,1,shade(24,64,111,13)+line('m-51 17-9 49m142-51 10 51',ink,8)+path('M-76 12q12-31 100-28 78 0 91 27l-5 17q-93 18-179 0Z','#dbb281',ink,3)+path('M-70 5q49-30 132-19l12 39-43 16-61-9Z','#df9b7b',ink)+path('M-70 5q49-30 132-19l12 39-43 16-61-9Z','url(#gingham)')+stickerAt('table',51,-15,44)+ (meal?(meal.endsWith('饺子')?stickerAt('dumplings',-25,-36,65):stickerAt('meal',-25,-36,65)+stickerAt(meal==='青菜面'?'greens':meal==='番茄面'?'tomato':'star',-4,-12,22)):oval(1,5,25,8,'#ede1ba','#97aa94',2)))+pot(860,290,.91)+sprig(13,511,1.27)
}
function market() {
  const stalls=repeat(5,index=>group(index*186-40,106,.75,box(0,17,200,103,5,'#ebd7af')+path('m-8 21 21-29h167l31 28Z','#9fb7a6','#92a38c')+box(30,38,33,45,3,'#c5cdb0')+box(88,38,43,45,3,'#c5cdb0')))
  const canopy=group(30,43,1,path('m12 39 30-40 366 1 47 39Z','#f4dfaa',ink,2.5)+repeat(8,index=>{
    const left=12+index*55
    return path(`M${left} 40l${29-index*3.5}-39h47l${index*3.5-22} 39v13q-25 17-54 0Z`,index%2?'#f8e4b7':'#80a995',ink,1.6)
  })+line('M12 40h438','#aa956e',2.3)+line('M38 62v160m388-166v154','#957854',7))
  const crate=(left:number,top:number,veg:string)=>group(left,top,1,path('m0 10 13-23 109 2 10 22-4 34-121-1Z','#dba977',ink,2.2)+repeat(8,index=>stickerAt(veg,9+(index%4)*24+(index>3?4:0),-26+Math.floor(index/4)*13,33,(index%3-1)*10))+path('M0 11q62 5 132 0l-5 31H5Z','url(#timber)',ink,2.2)+line('m8 24 112 0','#b28663',2)+oval(16,18,2,2,'#8a775b')+oval(114,18,2,2,'#8a775b'))
  return box(0,0,900,500,0,'url(#sky)')+oval(768,44,26,26,'#f9da8d')+cloud(478,45,.75)+cloud(785,79,.72)+stalls+
    path('M0 220q296-14 502-4t398-1v81H0Z','#c0cfac')+floorBoards(274,true)+light('M640 271h108l-90 229H495Z',.29)+
    canopy+neighbor(333,235,.98,'seller')+group(49,227,1,shade(198,68,217,16)+box(1,1,392,67,6,'url(#timber)',ink,3)+repeat(12,index=>line(`M${12+index*33} 8v54`,'#b98c63',1.6))+box(-4,-6,401,14,5,'#edc796',ink,2.5))+
    crate(122,215,'tomato')+crate(267,213,'greens')+
    group(76,211,1,box(-22,-30,44,36,6,'#8eb5a4',ink,2.2)+oval(0,-13,13,13,'#fff0c5',ink,1.5)+line('m0-13 7-5','#c27455',2.4)+path('m-28-34 56 0-6 8h-43Z','#d7d8b7',ink))+
    group(536,143,1,shade(114,153,136,13)+box(0,0,237,126,13,'#c2dac4','#788f83',3)+box(7,8,223,108,9,'url(#water)','#85aaa1',2)+path('M10 32q33-8 64 0t67-2 85-1','none','#e6f5df',3)+path('M10 100q53-13 99 1t117-3v14H11Z','#b9c399')+sprig(42,110,.73,'#81a588')+sprig(191,111,.59,'#86ae99')+repeat(4,index=>oval(138+index%2*7,72-index*10,4-index*.55,4-index*.55,'none','#eef5d9',1.8))+light('M34 12h17L25 92H12Z',.4)+box(-5,120,248,13,5,'#d3a879',ink,2.6)+line('m13 134-4 18m211-18 4 18',ink,5))+
    group(818,219,.8,stickerAt('basket',-25,5,87)+sprig(2,17,.62)+sprig(27,20,.76))+pot(494,274,.76)+bunting(488,38,346)+sprig(24,505,1.3,'#82a794')+sprig(888,502,1.25)
}
function mall() {
  const skyline=repeat(8,index=>group(index*130,164,.8,box(0,0,90,74,5,index%2?'#c9ced2':'#d0d5c8')+repeat(3,col=>box(10+col*24,13,14,21,2,'#b0c3bb'))))
  const skates=group(76,235,1,shade(74,66,98,12)+box(1,25,175,16,7,'#cba27c',ink)+line('m13 40-3 21m148-21 5 21',ink,6)+stickerAt('skate',23,-35,68,-8)+stickerAt('skate',88,-31,65,7))
  const pastries=group(574,165,1,shade(106,131,132,12)+box(0,28,234,91,8,'#ddaf94',ink,3)+box(6,40,222,22,4,'#ebbfa4',ink,1.4)+path('m-6 27 15-46h208l20 46Z','#c2dcd1',ink,3)+repeat(4,index=>stickerAt('bun',8+index*52,-5,48,index%2?5:-6))+path('m18-14 13 0-9 34h-14Z','#e8f0db')+box(-7,25,249,13,5,'#e9c69f',ink,2)+path('M-8-27 9-63h206l24 36Z','#f5d5b4',ink,2)+repeat(8,index=>path(`m${-8+index*31} -27 8-34 27 0-4 34v9q-16 11-31 0Z`,index%2?'#f9ddb8':'#d99c9a',ink,1.4))+stickerAt('bun',87,-99,51,-8))
  return box(0,0,900,500,0,'url(#wall)')+group(0,16,1,path('M0 5q461-43 900 3v84Q446 56 0 98Z','url(#sky)','#a9b6a6',3)+repeat(11,index=>line(`M${index*100-32} 4l-24 88`,'#f8e9cd',6))+cloud(266,32,.65)+cloud(723,31,.53))+
    skyline+box(0,216,900,67,0,'#c2c7c6')+repeat(17,index=>line(`M${index*56} 219v60`,'#dce0cd',2))+floorBoards(277,true)+
    path('M54 356q51-40 246-48 213-2 256 46 31 58-132 94-203 35-339-4-93-28-31-88Z','#add0c0','#8eb4a4',3)+path('M81 359q122-59 338-31 140 16 99 61-78 63-335 43-164-18-102-73Z','none','#f7e6bd',6)+path('M120 366q120-40 280-22 109 16 69 42-96 44-287 24-110-12-62-44Z','none','#d5e4cb',3)+
    skates+pot(333,277,1.04)+pastries+pot(861,286,.96)+pendant(491,75,'#c4abbb')+
    group(394,97,1,box(0,0,73,70,12,'#fff0cf','#b5a68e')+stickerAt('skate',8,7,55,6))+stickerAt('star',37,342,22,12)+stickerAt('star',467,419,17,-14)
}
const palettes:Record<Place,[string,string,string]>={
  home:['#fff0c9','#f4d8b0','#ddbc93'],school:['#c9e1d3','#b9d7bd','#e7d4a9'],grand:['#f8e4bd','#e7d5b0','#dfc6a2'],mall:['#ece6e7','#d8d4df','#e4d6ca'],market:['#e4f0d5','#c7d8b6','#e4ceaa']
}
function activityCorner(id:Place,life:Memories) {
  const {key,bounds:[x,y,width,height]}=extras[id]
  const mid=x+width/2,base=y+height-5
  const toySize=Math.min(width*.76,height*.91)
  let art=stickerAt(key,mid-toySize/2,base-toySize,toySize)
  if(id==='home'&&life.board?.some(Boolean)){
    art=life.board.map((piece,i)=>piece?woodBlock(piece,`x="${x+7+(i%columns)*23}" y="${base-92+Math.floor(i/columns)*22}" width="23" height="22"`):'').join('')
  }else if(id==='home'&&!life.board&&life.tower.length){
    art=life.tower.map((piece,index)=>stickerAt(piece,mid-30+index*2,base-46-index*25,58-index*4)).join('')
  }
  const stand=shade(mid,base+4,width*.48,8)+box(x+5,base-10,width-10,14,6,'#d6aa79',ink,2)+line(`M${x+13} ${base+4}v6m${width-26} -6v6`,ink,3)
  return stand+art
}
export function roomArt(id:Place,life:Memories){
  const illustration=id==='home'?home():id==='school'?school():id==='grand'?grand(life.fridge,life.meal,life.pinned):id==='market'?market():mall()
  const stalls=(attractions[id]||[]).map(({bounds:[x,y,w,h],key,picture})=>{
    const mid=x+w/2,base=y+h,size=Math.min(w,h)
    if(key==='clawGame'||key==='skateGame'||key==='listenMusic')return shade(mid,base-4,w*.44,7)+stickerAt(picture,mid-size/2,base-size,size)
    return shade(mid,base-2,w*.49,7)+box(x+5,base-23,w-10,23,7,key==='iceBuy'?'#b4d6c9':'#e9b29b',ink,2)+
      stickerAt(picture,mid-size*.48,base-size,size*.76,-10)+stickerAt(picture,mid-4,base-size*.77,size*.58,10)+box(x+1,base-23,w-2,7,3,'#f9d7a8',ink,2)
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1000" viewBox="0 0 900 500">${defs(...palettes[id])}${illustration}${id==='grand'&&life.fruitPlate?stickerAt('fruitBasket',609,206,45,-4):''}${activityCorner(id,life)}${stalls}${box(0,0,900,500,0,'url(#paper)')}</svg>`
}
