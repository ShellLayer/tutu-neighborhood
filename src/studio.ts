import { icon } from './art'
import { blockPieces, toyNames } from './pastimes'
import { columns, initialBoard, markInk, maxMarks, maxPoints, paints, paperHeight, paperWidth, sheet, woodBlock, type Brush, type Drawing } from './creations'
import { note } from './state'
import { sticker } from './stickers'
import { control, saveCreation, type StudioActions, type Table } from './studio-controls'
import { comicBook, recordPlayer } from './story-time'
import { bakery, picnic, setTable, weighVegetables } from './daily-play'
import { classPhoto } from './class-photo'
import { playFoley } from './foley'
import { bindDragToTargets } from './gesture'
import { toySceneURL, type ToyTheme } from './toy-scene'
import { shopArt } from './shop-art'

const titles={draw:'小小画室',blocks:'我的积木',fridge:'冰箱上的礼物',read:'兔兔绘本屋',listenMusic:'兔兔点唱机',
  picnic:'和小熊野餐',classPhoto:'兔兔照相馆',table:'一起摆筷子',bun:'小小面包店',tomato:'称番茄',greens:'称青菜'}
export type StudioKey=keyof typeof titles
export const isStudio=(key:string):key is StudioKey=>Object.hasOwn(titles,key)
const studioThemes:Record<StudioKey,ToyTheme>={
  draw:'gallery',blocks:'home',fridge:'home',read:'shop',listenMusic:'home',picnic:'park',
  classPhoto:'school',table:'kitchen',bun:'shop',tomato:'market',greens:'market'
}
const studioHints:Record<StudioKey,string>={
  draw:'选一种颜色，在纸上画一画',
  blocks:'把下面的积木拖到格子里',
  fridge:'挑一张画，拖到冰箱上',
  read:'选一本故事书，点图翻页',
  listenMusic:'点一张唱片，就能听歌',
  picnic:'把好吃的拖到餐盘里',
  classPhoto:'摆好姿势，拍一张照片',
  table:'把筷子拖到碗边',
  bun:'把面包拖到烤箱里',
  tomato:'把番茄拖到秤上',
  greens:'把青菜拖到秤上',
}
export function openStudio(dialog:HTMLDialogElement,key:StudioKey,actions:StudioActions){
  const controller=new AbortController(), signal=controller.signal
  dialog.classList.add('studio-dialog')
  dialog.setAttribute('aria-label',titles[key])
  dialog.innerHTML=`<section class="workshop" data-studio-room="${key}"><header>${sticker(key,40)}<h2>${titles[key]}</h2><button type="button" class="studio-ear" data-action="guide-hear" aria-label="听玩法">${shopArt('ear')}</button><button type="button" data-action="close" class="studio-close" aria-label="收起来">${icon('close',24)}</button></header><div class="studio-body"><p class="studio-hint" role="status">${studioHints[key]}</p><div class="studio-stage"></div></div></section>`
  const shell=dialog.querySelector<HTMLElement>('.workshop')!
  shell.style.backgroundImage='linear-gradient(#fffaf1b8,#fffaf1d2),url("'+toySceneURL(studioThemes[key])+'")'
  shell.style.backgroundSize='cover'
  shell.style.backgroundPosition='center'
  if(!dialog.open)dialog.showModal()
  const body=dialog.querySelector<HTMLElement>('.studio-stage')!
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
  let source=t.life.papers.at(-1), marks:Drawing=[], used=0, dirty=false
  let paperId='',color=0, brush:Brush='pen',pointer:number|null=null
  function loadPaper(paper:typeof source){
    source=paper
    paperId=Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-')
    marks=structuredClone(paper?.marks || [])
    used=marks.reduce((sum,mark)=>sum+mark.points.length,0)
    dirty=false
  }
  loadPaper(source)
  function keepDraft(){
    flushDraw()
    if(!dirty)return
    dirty=false
    t.life.papers=t.life.papers.filter(paper=>paper.id!==source?.id && paper.id!==paperId)
    source=undefined
    if(marks.length)t.life.papers.push({id:paperId,marks:structuredClone(marks)})
    t.save()
  }
  const full=t.life.bag.drawing>=99
  let packing=false
  const brushes:Brush[]=['pen','flower','star']
  const brushNames={pen:'画笔',flower:'小花印章',star:'星星印章'}
  const brushIcon=(type:Brush)=>type==='pen'?sticker('draw',34):`<svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true">${markInk({color:type==='star'?1:0,brush:type,points:[16*paperWidth+16]})}</svg>`
  t.body.innerHTML=`<div class="art-mat"><svg class="paint-paper" role="img" aria-label="画纸" viewBox="0 0 ${paperWidth} ${paperHeight}"><g></g></svg></div>
    <div class="paint-palette">${paints.map(([name,ink],i)=>control('color'+i,name,'<i></i>',`class="swatch" style="--paint:${ink}" aria-pressed="${i===0}"`)).join('')}</div>
    <div class="studio-actions"><div class="tools">${brushes.map(type=>control(type,brushNames[type],brushIcon(type),`aria-pressed="${brush===type}"`)).join('')}${control('undo','撤一笔','↶','disabled')}</div>
    ${control('pack','装进书包',sticker('bag',33)+'<span>装好</span>','class="studio-ok" disabled')}</div><p class="studio-notice" role="status">${full?'书包里的画装满啦':''}</p>`
  const svg=t.body.querySelector<SVGSVGElement>('.paint-paper')!,ink=svg.querySelector('g')!
  const firstColor=t.body.querySelector('.swatch')!
  firstColor.setAttribute('data-suggest','')
  const undo=t.body.querySelector<HTMLButtonElement>('[data-studio="undo"]')!,pack=t.body.querySelector<HTMLButtonElement>('[data-studio="pack"]')!
  let drawFrame=0
  function renderCurrent(){
    drawFrame=0
    const mark=marks.at(-1),element=ink.lastElementChild
    if(!mark||!element)return
    if(mark.brush==='pen'&&mark.points.length>1&&element.tagName.toLowerCase()==='polyline'){
      element.setAttribute('points',mark.points.map(point=>`${point%paperWidth},${Math.floor(point/paperWidth)}`).join(' '))
    }else element.outerHTML=markInk(mark)
  }
  function queueDraw(){if(!drawFrame)drawFrame=requestAnimationFrame(renderCurrent)}
  function flushDraw(){if(drawFrame){cancelAnimationFrame(drawFrame);renderCurrent()}}
  const sync=()=>{undo.disabled=!marks.length;pack.disabled=!marks.length||t.life.bag.drawing>=99}
  function display(){
    ink.innerHTML=marks.map(markInk).join('');sync()
    t.body.querySelector('.draft-tray')?.remove()
    if(t.life.papers.length>1)t.body.insertAdjacentHTML('afterbegin','<div class="gift-tray draft-tray" aria-label="未画完的画">'+t.life.papers.map((paper,i)=>control('paper-'+paper.id,'接着画第'+(i+1)+'张',sheet(paper.marks))).join('')+'</div>')
  }
  display()
  function position(event:PointerEvent){
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM()!.inverse())
    const x=Math.max(0,Math.min(paperWidth-1,Math.round(point.x))),y=Math.max(0,Math.min(paperHeight-1,Math.round(point.y)))
    return y*paperWidth+x
  }
  function hintFull(){t.body.querySelector('.studio-notice')!.textContent='画纸满啦，装好吧';t.voice('paperFull')}
  svg.addEventListener('pointerdown',event=>{
    if(packing||pointer!==null||event.button!==0)return
    if(marks.length>=maxMarks||used>=maxPoints){hintFull();return}
    pointer=event.pointerId;svg.setPointerCapture(pointer)
    const mark={color,brush,points:[position(event)]}
    dirty=true;marks.push(mark);used++;ink.insertAdjacentHTML('beforeend',markInk(mark));sync()
  },{signal:t.signal})
  svg.addEventListener('pointermove',event=>{
    if(pointer!==event.pointerId||marks.at(-1)?.brush!=='pen'||used>=maxPoints)return
    const pos=position(event),mark=marks[marks.length-1],last=mark.points[mark.points.length-1]
    if(Math.hypot(pos%paperWidth-last%paperWidth,Math.floor(pos/paperWidth)-Math.floor(last/paperWidth))<2)return
    dirty=true;mark.points.push(pos);used++;queueDraw()
    if(used===maxPoints)hintFull()
  },{signal:t.signal})
  svg.addEventListener('lostpointercapture',()=>{pointer=null;keepDraft()},{signal:t.signal})
  window.addEventListener('pagehide',keepDraft,{signal:t.signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)keepDraft()},{signal:t.signal})
  t.signal.addEventListener('abort',keepDraft,{once:true})
  t.clicks((key,button)=>{
    flushDraw()
    if(key.startsWith('paper-')){
      keepDraft();loadPaper(t.life.papers.find(paper=>paper.id===key.slice(6)));display();return
    }
    if(key==='pack'&&marks.length&&t.life.bag.drawing<99&&!packing){
      packing=true;pack.disabled=true
      dirty=false;t.life.papers=t.life.papers.filter(paper=>paper.id!==source?.id && paper.id!==paperId)
      t.life.drawings.push(marks);t.life.bag.drawing++
      note(t.life,'school','把自己画的画装进了书包','draw')
      saveCreation(t,()=>t.done('bagArt','bag'));return
    }
    if(key==='undo'){
      const last=marks.pop()
      if(last){used-=last.points.length;ink.lastElementChild?.remove();t.body.querySelector('.studio-notice')!.textContent=full?'书包里的画装满啦':''}
      if(last){dirty=true;keepDraft()}
      sync();return
    }
    const palette=key.startsWith('color')
    if(palette)color=Number(key.slice(5))
    else if(brushes.includes(key as Brush))brush=key as Brush
    else return
    firstColor.removeAttribute('data-suggest');svg.setAttribute('data-suggest','')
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
    <div class="block-pieces">${tools.map(key=>control(key,toyNames[key]||'拿走',key==='remove'?icon('trash',24):woodBlock(key,'width="44" height="44"'),`aria-pressed="${key===piece}"`)).join('')}</div>
    <div class="studio-actions">${control('undo','撤一步',icon('replay',22),'disabled')}${control('done','搭好了',sticker('blocks',32)+'搭好了','class="studio-ok"')}</div>`
  const cells=[...t.body.querySelectorAll<HTMLButtonElement>('.block-board button')]
  const firstPiece=t.body.querySelector('.block-pieces button')!
  firstPiece.setAttribute('data-suggest','')
  const undo=t.body.querySelector<HTMLButtonElement>('[data-studio="undo"]')!
  function cell(i:number){
    cells[i].innerHTML=board[i]?woodBlock(board[i]):'<i aria-hidden="true">＋</i>'
    cells[i].setAttribute('aria-label',`第${Math.floor(i/columns)+1}排第${i%columns+1}格，${toyNames[board[i]]||'空位'}`)
  }
  cells.forEach((_,i)=>cell(i))
  bindDragToTargets({root:t.body,sourcesSelector:'.block-pieces button[data-studio]',targetsSelector:'.block-board button[data-studio]',
    signal:t.signal,foley:kind=>playFoley(kind,t.sound()),idAttribute:'studio',
    onDrop:(id,target)=>{
      if(!tools.includes(id))return
      const i=Number(target.slice(4))
      if(!Number.isInteger(i)||!cells[i])return
      const next=id==='remove'?'':id
      if(board[i]===next)return
      history.push({i,previous:board[i]});board[i]=next;cell(i);playFoley('wood',t.sound());t.life.board=[...board];t.save();undo.disabled=!history.length
    }})
  t.clicks((key,button)=>{
    if(tools.includes(key)){
      piece=key;t.body.querySelectorAll('.block-pieces button').forEach(el=>el.setAttribute('aria-pressed',String(el===button)))
      t.body.querySelector('[data-suggest]')?.removeAttribute('data-suggest')
      const floor=key==='remove'?board.findIndex(Boolean):board.lastIndexOf('')
      cells[floor]?.setAttribute('data-suggest','');return
    }
    if(key==='done'){
      if(history.length){note(t.life,'home','摆好了自己的积木天地','blocks');t.save()}
      t.done('towerDone','blocks');return
    }
    if(key==='undo'){
      const last=history.pop()
      if(last){board[last.i]=last.previous;cell(last.i);playFoley('wood',t.sound());t.life.board=[...board];t.save()}
    }else if(key.startsWith('cell')){
      const i=Number(key.slice(4)),next=piece==='remove'?'':piece
      if(board[i]!==next){history.push({i,previous:board[i]});board[i]=next;cell(i);playFoley('wood',t.sound());t.life.board=[...board];t.save()}
      t.body.querySelector('[data-suggest]')?.removeAttribute('data-suggest');firstPiece.setAttribute('data-suggest','')
    }
    undo.disabled=!history.length
  })
  t.voice('blocks')
}
function gifts(t:Table){
  const life=t.life
  let page=0,sending=false
  function openAlbum(index:number){
    page=Math.max(0,Math.min(index,life.album.length-1))
    const gift=life.album[page]
    if(!gift){gallery();return}
    const art=gift.kind==='photo' ? '<img loading="lazy" decoding="async" src="'+gift.art+'" alt="送给爷爷奶奶的照片">' : sheet(gift.art)
    t.body.innerHTML='<div class="fridge-display"><div class="pinned-sheet album-page">'+art+'</div></div><div class="studio-actions">'+
      control('older','上一张',icon('back',26),page===0?'disabled':'')+'<span>'+(page+1)+' / '+life.album.length+'</span>'+
      control('newer','下一张',icon('arrow',26),page===life.album.length-1?'disabled':'')+
      control('fridge','回冰箱',sticker('fridge',36))+'</div>'
  }
  function gallery(delivered=false){
    const drawings=life.drawings.map((drawing,i)=>control('gift'+i,'送第'+(i+1)+'张画',sheet(drawing))).reverse()
    if(life.bag.drawing>life.drawings.length)drawings.push(control('legacy','送彩色画',sheet(null)))
    life.photos.forEach((photo,i)=>drawings.push(control('photo'+i,'送第'+(i+1)+'张照片','<img loading="lazy" decoding="async" src="'+photo+'" alt="">')))
    const pictures=(life.fridge?`<div class="pinned-sheet">${sheet(life.pinned)}</div>`:'')+
      (life.fridgePhoto?'<div class="pinned-sheet"><img loading="lazy" decoding="async" src="'+life.fridgePhoto+'" alt="冰箱上的兔兔照片"></div>':'')
    const picture=pictures||sticker('grand',104)
    t.body.innerHTML=`<div class="fridge-display">${picture}</div>${drawings.length?`<p class="short-line">送哪张？</p><div class="gift-tray">${drawings.join('')}</div>`:''}`
    if(delivered){
      t.body.querySelector('.gift-tray')?.remove()
      const label=t.body.querySelector('.short-line')
      if(label)label.remove()
      t.body.insertAdjacentHTML('beforeend','<p class="short-line">贴好啦！</p>'+(drawings.length?'<div class="studio-actions">'+control('more','再送一张',sticker('bag',32)+'再送一张','class="studio-ok"')+'</div>':''))
    }
    if(life.album.length)t.body.insertAdjacentHTML('beforeend','<div class="studio-actions">'+control('album','翻相册',sticker('album',38)+'翻相册','class="studio-ok"')+'</div>')
    if(!drawings.length&&!pictures)t.body.insertAdjacentHTML('beforeend',
      '<p class="short-line">冰箱上还空着，去幼儿园画一张吧</p>'+
      (t.travel?'<div class="studio-actions">'+control('go-draw','去幼儿园画画',sticker('draw',30)+'去画画','class="studio-ok"')+'</div>':''))
  }
  gallery();t.voice(life.bag.drawing||life.photos.length?'giftPick':life.fridge||life.fridgePhoto?'seePic':'needPic')
  t.clicks(key=>{
    if(key==='go-draw'){t.travel?.('school',0);return}
    if(key==='album'){openAlbum(life.album.length-1);return}
    if(key==='older'||key==='newer'){openAlbum(page+(key==='older'?-1:1));return}
    if(key==='more'||key==='fridge'){gallery();return}
    if(sending)return
    if(key.startsWith('photo')){
      const index=Number(key.slice(5))
      if(!life.photos[index])return
      life.fridgePhoto=life.photos.splice(index,1)[0]
      life.album.push({kind:'photo',art:life.fridgePhoto})
      note(life,'grand','把穿着这套衣服的照片送给爷爷奶奶','classPhoto')
      delivered('photoGift');return
    }
    if(!life.bag.drawing)return
    if(key==='legacy'&&life.bag.drawing>life.drawings.length)life.pinned=null
    else if(key.startsWith('gift')){
      const index=Number(key.slice(4))
      if(!life.drawings[index])return
      life.pinned=life.drawings.splice(index,1)[0]
    }else return
    life.album.push({kind:'drawing',art:life.pinned})
    life.bag.drawing--;life.fridge=true;note(life,'grand','爷爷奶奶把兔兔送的画贴上了冰箱','draw')
    delivered('fridge')
  })
  function delivered(cue:'photoGift'|'fridge'){
    sending=true
    saveCreation(t,()=>{sending=false;gallery(true);t.voice(cue)})
  }
}

