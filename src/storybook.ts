import { columns, initialBoard, sheet, woodBlock } from './creations'
import { tourURL } from './tour-art'
import type { Memories, Place } from './state'
import { loadFatBunny } from './fat-bunny-store'

// Keep the child's own creations visible in the room where they were left.
export function keepsakes(id:Place, part:number, life:Memories) {
  let art = ''
  const pictures:{src:string;x:number;y:number;size:number}[]=[]
  function sticker(image:string,x:number,y:number,size:number){
    pictures.push({src:tourURL(image),x,y,size})
  }
  if (id === 'home' && part === 0) {
    const board = life.board || initialBoard(life.tower)
    const usedCols = new Set<number>()
    board.forEach((piece, i) => { if (piece) usedCols.add(i % columns) })
    const shadows = [...usedCols].map(col =>
      `<ellipse cx="${106+col*22}" cy="368" rx="14" ry="4.2" fill="#4a3118" opacity=".24"/>`
    ).join('')
    art = shadows + board.map((piece, i) => piece ? woodBlock(piece,
      `x="${93+(i%columns)*22}" y="${285+Math.floor(i/columns)*20}" width="24" height="24"`) : '').join('')
  }
  if (id === 'grand' && part === 1) {
    if (life.pinned) art += sheet(life.pinned, 'x="414" y="106" width="56" height="34" transform="rotate(-3 442 123)"')
    else if (life.fridge) sticker('palette',420,106,37)
    if (life.fridgePhoto) art += '<image href="'+life.fridgePhoto+'" x="408" y="153" width="69" height="46" transform="rotate(3 443 176)"/>'
    if (life.fruitPlate) sticker('fruits',764,158,46)
    if (life.meal) sticker(life.meal.endsWith('饺子')?'dumpling':'noodles',706,154,42)
  }
  if ((id==='home'&&part===4)||(id==='grand'&&part===1)){
    const waiting=life.kitchens[id]
    if(Object.values(waiting).some(count=>count>0)){
      const x=id==='home'?376:624, y=id==='home'?174:149
      const dish=waiting.friedRice?'friedRice':waiting.tomatoEgg?'tomatoEgg':'noodles'
      sticker(dish,x,y,60)
      if(dish==='noodles'&&(waiting.tomato||waiting.greens))sticker(waiting.tomato?'tomato':'cabbage',x+36,y+28,24)
    }
  }
  // Goods the child made in the shops come home with them.
  const shop=loadFatBunny()
  if(id==='home'&&part===4&&shop.cakes.length)sticker('cake',700,120,50)
  if(id==='home'&&part===0&&shop.books.some(book=>book.kind==='written'))sticker('book',500,252,36)
  if(id==='home'&&part===1&&shop.toys.length)sticker('printer3d',432,236,42)
  const svg=art ? '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="500" viewBox="0 0 900 500">'+art+'</svg>' : ''
  return {svg,pictures}
}
