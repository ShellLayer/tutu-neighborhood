import { stickerAt } from './stickers'
import { blockPieces } from './pastimes'

export const paints = [
  ['珊瑚红','#e47663'], ['太阳黄','#efb740'], ['青草绿','#77aa70'],
  ['湖水蓝','#61a6c0'], ['葡萄紫','#9b83ba'], ['巧克力','#805e50']
] as const
export const paperWidth=320, paperHeight=192, maxPoints=1600, maxMarks=200
export type Brush='pen'|'flower'|'star'
export type Mark={color:number; brush:Brush; points:number[]}
export type Drawing=Mark[]
export function validDrawing(value:unknown):value is Drawing {
  if(!Array.isArray(value)||!value.length||value.length>maxMarks)return false
  let total=0
  return value.every(mark=>{
    if(!mark||!Number.isInteger(mark.color)||!paints[mark.color]||
      !['pen','star','flower'].includes(mark.brush)||!Array.isArray(mark.points)||!mark.points.length)return false
    total+=mark.points.length
    return total<=maxPoints&&(mark.brush==='pen'||mark.points.length===1)&&
      mark.points.every((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<paperWidth*paperHeight)
  })
}
export function markInk(mark:Mark){
  const fill=paints[mark.color][1], pos=mark.points[0]
  const x=pos%paperWidth, y=Math.floor(pos/paperWidth)
  if(mark.brush==='star')return `<path transform="translate(${x} ${y})" d="m0-13 4.1 8 9 1.5-6.5 6.4 1.5 9-8.1-4.2-8.1 4.2 1.5-9L-13-3.5l9-1.5Z" fill="${fill}"/>`
  if(mark.brush==='flower')return `<g transform="translate(${x} ${y})" fill="${fill}">${[0,72,144,216,288].map(a=>`<ellipse cy="-6" rx="4.7" ry="7" transform="rotate(${a})"/>`).join('')}<circle r="3.6" fill="#fff0b9"/></g>`
  if(mark.points.length===1)return `<circle cx="${x}" cy="${y}" r="3.6" fill="${fill}"/>`
  const pairs=mark.points.map(n=>`${n%paperWidth},${Math.floor(n/paperWidth)}`).join(' ')
  return `<polyline fill="none" stroke="${fill}" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round" points="${pairs}"/>`
}
export function sheet(drawing:Drawing|null,frame=''){
  const art=drawing?drawing.map(markInk).join(''):stickerAt('draw',80,14,164)
  return `<svg ${frame} viewBox="0 0 ${paperWidth} ${paperHeight}" aria-hidden="true"><rect width="100%" height="100%" fill="#fffaf0"/>${art}</svg>`
}
const blockFaces:Record<string,string>={
  cube:'<rect x="1" y="1" width="62" height="62" rx="3" fill="#e9b854"/><path d="M5 57V7h44" class="grain"/>',
  arch:'<path d="M1 63V4q0-3 3-3h56q3 0 3 3v59H45V48a13 16 0 0 0-26 0v15Z" fill="#8bb8a7"/><path d="M5 49V6h39" class="grain"/>',
  roof:'<path d="M1 62 29.8 3q2-4 4.4 0L63 62Z" fill="#df937a"/><path d="m9 55 22-46" class="grain"/>',
  dome:'<path d="M1 63C1-15 63-15 63 63Z" fill="#8eb3ca"/><path d="M6 51q2-24 13-34" class="grain"/>'
}
export function woodBlock(piece:string,frame=''){
  const shape=blockFaces[piece]
  if(!shape)return ''
  const face=shape.replace('class="grain"', 'fill="none" stroke="#fff2c5" opacity=".75" stroke-width="2.5"')
  return `<svg ${frame} viewBox="0 0 64 64" preserveAspectRatio="none" aria-hidden="true"><g stroke="#887054" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${face}</g></svg>`
}
export const columns=5, rows=4
export function validBoard(value:unknown):value is string[]{
  return Array.isArray(value)&&value.length===columns*rows&&value.every(piece=>piece===''||blockPieces.includes(piece))
}
export function initialBoard(tower:string[]){
  const board:string[]=Array(columns*rows).fill('')
  tower.forEach((piece,i)=>{board[(rows-i-1)*columns+2]=piece})
  return board
}
