import { columns, initialBoard, sheet, woodBlock } from './creations'
import { stickerAt } from './stickers'
import type { Memories, Place } from './state'

// Keep the child's own creations visible in the room where they were left.
export function keepsakes(id:Place, part:number, life:Memories) {
  let art = ''
  if (id === 'home' && part === 0) {
    const board = life.board || initialBoard(life.tower)
    art = board.map((piece, i) => piece ? woodBlock(piece,
      `x="${84+(i%columns)*19}" y="${277+Math.floor(i/columns)*18}" width="19" height="19"`) : '').join('')
  }
  if (id === 'grand' && part === 1) {
    if (life.pinned) art += sheet(life.pinned, 'x="414" y="106" width="56" height="34" transform="rotate(-3 442 123)"')
    else if (life.fridge) art += stickerAt('draw',420,106,37)
    if (life.fridgePhoto) art += '<image href="'+life.fridgePhoto+'" x="408" y="153" width="69" height="46" transform="rotate(3 443 176)"/>'
    if (life.fruitPlate) art += stickerAt('fruitBasket',645,177,46)
    if (life.meal) art += stickerAt('meal',722,184,42)
  }
  if ((id==='home'&&part===4)||(id==='grand'&&part===1)){
    const waiting=life.kitchens[id]
    if(waiting.tomato+waiting.greens+waiting.plain){
      const x=id==='home'?414:562, y=id==='home'?234:170
      art+=stickerAt('meal',x,y,52)
      if(waiting.tomato||waiting.greens)art+=stickerAt(waiting.tomato?'tomato':'greens',x+32,y+26,22)
    }
  }
  return art ? '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="500" viewBox="0 0 900 500">'+art+'</svg>' : ''
}
