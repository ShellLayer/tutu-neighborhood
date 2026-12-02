import { icon } from './art'
import { blockPieces, toyNames } from './pastimes'
import { columns, initialBoard, markInk, maxMarks, maxPoints, paints, paperHeight, paperWidth, sheet, woodBlock, type Brush, type Drawing } from './creations'
import { note } from './state'
import { sticker } from './stickers'
import { control, type StudioActions, type Table } from './studio-controls'
import { comicBook, recordPlayer } from './story-time'
import { bakery, picnic, setTable, weighVegetables } from './daily-play'
import { classPhoto } from './class-photo'

const titles={draw:'小小画室',blocks:'我的积木',fridge:'冰箱上的礼物',read:'小熊等雨停',listenMusic:'兔兔点唱机',
  picnic:'和小熊野餐',classPhoto:'兔兔照相馆',table:'一起摆筷子',bun:'小小面包店',tomato:'称番茄',greens:'称青菜'}
export type StudioKey=keyof typeof titles
export const isStudio=(key:string):key is StudioKey=>Object.hasOwn(titles,key)
export function openStudio(dialog:HTMLDialogElement,key:StudioKey,actions:StudioActions){
  const controller=new AbortController(), signal=controller.signal
  dialog.classList.add('studio-dialog')
  dialog.setAttribute('aria-label',titles[key])
  dialog.innerHTML=`<section class="workshop" data-studio-room="${key}"><header>${sticker(key,40)}<h2>${titles[key]}</h2><button type="button" data-action="close" class="studio-close" aria-label="收起来">${icon('close',24)}</button></header><div class="studio-body"></div></section>`
  if(!dialog.open)dialog.showModal()
  const body=dialog.querySelector<HTMLElement>('.studio-body')!
  const table:Table={...actions,body,signal,clicks(run){
    body.addEventListener('click',event=>{
      const button=(event.target as Element).closest<HTMLButtonElement>('button[data-studio]')
      if(button&&!button.disabled)run(button.dataset.studio!,button)
    },{signal})
  }}
  switch(key){
    case 'draw':paint(table);break
    case 'blocks':blocks(table);break
    case 'fridge':gifts(table);break
    case 'read':comicBook(table);break
    case 'listenMusic':recordPlayer(table);break
    case 'classPhoto':classPhoto(table);break
    case 'picnic':picnic(table);break
    case 'table':setTable(table);break
    case 'bun':bakery(table);break
    case 'tomato':case 'greens':weighVegetables(table,key);break
  }
  return ()=>{controller.abort();dialog.classList.remove('studio-dialog');dialog.removeAttribute('aria-label')}
}
function paint(t:Table){
  const marks:Drawing=[]
  let color=0, brush:Brush='pen',pointer:number|null=null,used=0
  const full=t.life.bag.drawing>=99
  const brushes:Brush[]=['pen','flower','star']
  const brushNames={pen:'画笔',flower:'小花印章',star:'星星印章'}
  const brushIcon=(type:Brush)=>type==='pen'?sticker('draw',34):`<svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true">${markInk({color:type==='star'?1:0,brush:type,points:[16*paperWidth+16]})}</svg>`
  t.body.innerHTML=`<div class="art-mat"><svg class="paint-paper" role="img" aria-label="画纸" viewBox="0 0 ${paperWidth} ${paperHeight}"><g></g></svg></div>
    <div class="paint-palette">${paints.map(([name,ink],i)=>control('color'+i,name,'<i></i>',`class="swatch" style="--paint:${ink}" aria-pressed="${i===0}"`)).join('')}</div>
    <div class="studio-actions"><div class="tools">${brushes.map(type=>control(type,brushNames[type],brushIcon(type),`aria-pressed="${brush===type}"`)).join('')}${control('undo','撤一笔','↶','disabled')}</div>
    ${control('pack','装进书包',sticker('bag',33)+'<span>装好</span>','class="studio-ok" disabled')}</div><p class="studio-notice" role="status">${full?'书包里的画装满啦':''}</p>`
  const svg=t.body.querySelector<SVGSVGElement>('.paint-paper')!,ink=svg.querySelector('g')!
  const undo=t.body.querySelector<HTMLButtonElement>('[data-studio="undo"]')!,pack=t.body.querySelector<HTMLButtonElement>('[data-studio="pack"]')!
  const sync=()=>{undo.disabled=!marks.length;pack.disabled=!marks.length||full}
  function position(event:PointerEvent){
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM()!.inverse())
    const x=Math.max(0,Math.min(paperWidth-1,Math.round(point.x))),y=Math.max(0,Math.min(paperHeight-1,Math.round(point.y)))
    return y*paperWidth+x
  }
  function hintFull(){t.body.querySelector('.studio-notice')!.textContent='画纸满啦，装好吧';t.voice('paperFull')}
  svg.addEventListener('pointerdown',event=>{
    if(pointer!==null||event.button!==0)return
    if(marks.length>=maxMarks||used>=maxPoints){hintFull();return}
    pointer=event.pointerId;svg.setPointerCapture(pointer)
    const mark={color,brush,points:[position(event)]}
    marks.push(mark);used++;ink.insertAdjacentHTML('beforeend',markInk(mark));sync()
  },{signal:t.signal})
  svg.addEventListener('pointermove',event=>{
    if(pointer!==event.pointerId||marks.at(-1)?.brush!=='pen'||used>=maxPoints)return
    const pos=position(event),mark=marks[marks.length-1],last=mark.points[mark.points.length-1]
    if(Math.hypot(pos%paperWidth-last%paperWidth,Math.floor(pos/paperWidth)-Math.floor(last/paperWidth))<2)return
    mark.points.push(pos);used++;ink.lastElementChild!.outerHTML=markInk(mark)
    if(used===maxPoints)hintFull()
  },{signal:t.signal})
  svg.addEventListener('lostpointercapture',()=>{pointer=null},{signal:t.signal})
  t.clicks((key,button)=>{
    if(key==='pack'&&marks.length&&!full){
      t.life.drawings.push(marks);t.life.bag.drawing++
      note(t.life,'school','把自己画的画装进了书包','draw');t.save();t.done('bagArt','bag');return
    }
    if(key==='undo'){
      const last=marks.pop()
      if(last){used-=last.points.length;ink.lastElementChild?.remove();t.body.querySelector('.studio-notice')!.textContent=full?'书包里的画装满啦':''}
      sync();return
    }
    const palette=key.startsWith('color')
    if(palette)color=Number(key.slice(5))
    else if(brushes.includes(key as Brush))brush=key as Brush
    else return
    const group=palette?'.paint-palette':'.tools'
    t.body.querySelectorAll(`${group} [aria-pressed]`).forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
  })
  t.voice(full?'bagFull':'paintStart')
}
function blocks(t:Table){
  const board=[...(t.life.board??initialBoard(t.life.tower))]
  const history:{i:number;previous:string}[]=[]
  let piece=blockPieces[0]
  const tools=[...blockPieces,'remove']
  t.body.innerHTML=`<div class="block-board">${board.map((_,i)=>control('cell'+i,'放积木','')).join('')}</div>
    <div class="block-pieces">${tools.map(key=>control(key,toyNames[key]||'拿走',key==='remove'?'⌫':sticker(key,44),`aria-pressed="${key===piece}"`)).join('')}</div>
    <div class="studio-actions">${control('undo','撤一步','↶','disabled')}${control('done','搭好了',sticker('blocks',32)+'搭好了','class="studio-ok"')}</div>`
  const cells=[...t.body.querySelectorAll<HTMLButtonElement>('.block-board button')]
  const undo=t.body.querySelector<HTMLButtonElement>('[data-studio="undo"]')!
  function cell(i:number){
    cells[i].innerHTML=board[i]?woodBlock(board[i]):'<i aria-hidden="true">＋</i>'
    cells[i].setAttribute('aria-label',`第${Math.floor(i/columns)+1}排第${i%columns+1}格，${toyNames[board[i]]||'空位'}`)
  }
  cells.forEach((_,i)=>cell(i))
  t.clicks((key,button)=>{
    if(tools.includes(key)){
      piece=key;t.body.querySelectorAll('.block-pieces button').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));return
    }
    if(key==='done'){
      if(history.length){t.life.board=board;note(t.life,'home','摆好了自己的积木天地','blocks');t.save()}
      t.done('towerDone','blocks');return
    }
    if(key==='undo'){
      const last=history.pop()
      if(last){board[last.i]=last.previous;cell(last.i)}
    }else if(key.startsWith('cell')){
      const i=Number(key.slice(4)),next=piece==='remove'?'':piece
      if(board[i]!==next){history.push({i,previous:board[i]});board[i]=next;cell(i)}
    }
    undo.disabled=!history.length
  })
  t.voice('blocks')
}
function gifts(t:Table){
  const life=t.life
  function gallery(delivered=false){
    const drawings=life.drawings.map((drawing,i)=>control('gift'+i,'送第'+(i+1)+'张画',sheet(drawing))).reverse()
    if(life.bag.drawing>life.drawings.length)drawings.push(control('legacy','送彩色画',sheet(null)))
    life.photos.forEach((photo,i)=>drawings.push(control('photo'+i,'送第'+(i+1)+'张照片','<img src="'+photo+'" alt="">')))
    const pictures=(life.fridge?`<div class="pinned-sheet">${sheet(life.pinned)}</div>`:'')+
      (life.fridgePhoto?'<div class="pinned-sheet"><img src="'+life.fridgePhoto+'" alt="冰箱上的兔兔照片"></div>':'')
    const picture=pictures||sticker('grand',104)
    t.body.innerHTML=`<div class="fridge-display">${picture}</div>${drawings.length?`<p class="short-line">送哪张？</p><div class="gift-tray">${drawings.join('')}</div>`:''}`
    if(delivered){
      t.body.querySelector('.gift-tray')?.remove()
      const label=t.body.querySelector('.short-line')
      if(label)label.remove()
      t.body.insertAdjacentHTML('beforeend','<p class="short-line">贴好啦！</p>'+(drawings.length?'<div class="studio-actions">'+control('more','再送一张',sticker('bag',32)+'再送一张','class="studio-ok"')+'</div>':''))
    }
    if(!drawings.length&&!pictures)t.body.insertAdjacentHTML('beforeend','<p class="short-line">去幼儿园画画、拍照吧</p>')
  }
  gallery();t.voice(life.bag.drawing||life.photos.length?'giftPick':life.fridge||life.fridgePhoto?'seePic':'needPic')
  t.clicks(key=>{
    if(key==='more'){gallery();return}
    if(key.startsWith('photo')){
      const index=Number(key.slice(5))
      if(!life.photos[index])return
      life.fridgePhoto=life.photos.splice(index,1)[0]
      note(life,'grand','把穿着这套衣服的照片送给爷爷奶奶','classPhoto')
      t.save();gallery(true);t.voice('photoGift');return
    }
    if(!life.bag.drawing)return
    if(key==='legacy'&&life.bag.drawing>life.drawings.length)life.pinned=null
    else if(key.startsWith('gift')){
      const index=Number(key.slice(4))
      if(!life.drawings[index])return
      life.pinned=life.drawings.splice(index,1)[0]
    }else return
    life.bag.drawing--;life.fridge=true;note(life,'grand','爷爷奶奶把兔兔送的画贴上了冰箱','draw')
    t.save();gallery(true);t.voice('fridge')
  })
}
