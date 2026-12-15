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
  cube:
    '<path d="M3 12 11 4h49l-8 8Z" fill="#6ab5f7"/>'+
    '<path d="M52 12 60 4v49l-8 8Z" fill="#1e59a3"/>'+
    '<rect x="3" y="12" width="49" height="49" rx="2.5" fill="#2f80d4"/>'+
    '<path d="M8 18h36M8 18v34" fill="none" stroke="#9ad0ff" stroke-width="2.6" stroke-linecap="round" opacity=".68"/>'+
    '<path d="M10 34h34M12 46h28" fill="none" stroke="#1b4f91" stroke-width="1.4" stroke-linecap="round" opacity=".2"/>',
  arch:
    '<path d="M3 12 11 4h49l-8 8Z" fill="#ffe27a"/>'+
    '<path d="M52 12 60 4v49l-8 8Z" fill="#d48e12"/>'+
    '<path d="M18 61V46a10 13 0 0 1 19 0v15h-6V47a6 8 0 0 0-7-2v16Z" fill="#b8770b" opacity=".55"/>'+
    '<path d="M3 61V12h49v49H38V47a10.5 13.5 0 0 0-21 0v14Z" fill="#f5bd27"/>'+
    '<path d="M8 17h36M8 17v36" fill="none" stroke="#fff3b8" stroke-width="2.5" stroke-linecap="round" opacity=".72"/>',
  roof:
    '<path d="M29 5 37 2 60 54 52 61Z" fill="#b42a21"/>'+
    '<path d="M3 61 29 5 52 61Z" fill="#e54538"/>'+
    '<path d="M3 61 29 5 29 61Z" fill="#f05f52" opacity=".45"/>'+
    '<path d="m11 54 18-39" fill="none" stroke="#ffc2b8" stroke-width="2.6" stroke-linecap="round" opacity=".65"/>',
  dome:
    '<path d="M12 61C12 10 60 10 60 61Z" fill="#2b7e45"/>'+
    '<path d="M3 61C3 6 53 6 53 61Z" fill="#42a85f"/>'+
    '<path d="M10 52c2-20 10-31 19-34" fill="none" stroke="#a6ebba" stroke-width="3" stroke-linecap="round" opacity=".7"/>'+
    '<ellipse cx="22" cy="24" rx="5.5" ry="3.2" transform="rotate(-28 22 24)" fill="#bdf5cc" opacity=".45"/>'
}
export function woodBlock(piece:string,frame=''){
  const shape=blockFaces[piece]
  if(!shape)return ''
  return `<svg ${frame} viewBox="0 0 64 64" preserveAspectRatio="none" aria-hidden="true"><g stroke="#5c422c" stroke-opacity=".28" stroke-width="1.3" stroke-linejoin="round">${shape}</g></svg>`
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
