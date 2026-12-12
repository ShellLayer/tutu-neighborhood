import { roomImage } from './indoors'
import { note, photoLimit } from './state'
import { artPath, sticker, stickerInk } from './stickers'
import { control, saveCreation, type Table } from './studio-controls'
import { actorImage } from './travel-outfit'

const decorations = {flower:'小花',star:'星星',bear:'小熊',skateBadge:'轮滑奖章'} as const
type Decoration = keyof typeof decorations

async function loadImage(src:string) {
  const image=new Image()
  image.src=src
  await image.decode()
  return image
}
export function classPhoto(t:Table) {
  let decoration:Decoration='flower', captured='', packed=false
  const full=t.life.photos.length>=photoLimit
  const keys = (Object.keys(decorations) as Decoration[]).filter(key=>key!=='skateBadge'||t.life.skateStar)
  t.body.innerHTML=`<div class="photo-booth"><canvas width="432" height="288" role="img" aria-label="今天的兔兔"></canvas></div>
    <div class="life-choices photo-stamps">${keys.map(key=>control(key,decorations[key]+'贴花',sticker(key,38),`aria-pressed="${key===decoration}"`)).join('')}</div>
    <div class="life-footer">${control('shutter','拍一张',sticker('classPhoto',36)+'拍一张','class="life-go" disabled')}</div><p class="studio-notice" role="status"></p>`
  const canvas=t.body.querySelector('canvas')!, ctx=canvas.getContext('2d')!
  const shutter=t.body.querySelector<HTMLButtonElement>('[data-studio="shutter"]')!
  const notice=t.body.querySelector<HTMLElement>('.studio-notice')!
  const assets=Promise.all([loadImage(roomImage('school',0)),loadImage(actorImage()),...keys.map(key=>loadImage(artPath(key)??
    'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 64 64">'+stickerInk(key)+'</svg>')))])
  function paint(images:HTMLImageElement[]) {
    const [room,child]=images
    ctx.fillStyle='#fff8e6';ctx.fillRect(0,0,432,288)
    ctx.save();ctx.beginPath();ctx.rect(9,9,414,262);ctx.clip()
    const zoom=Math.max(414/room.width,262/room.height)
    ctx.drawImage(room,216-room.width*zoom/2,140-room.height*zoom/2,room.width*zoom,room.height*zoom)
    ctx.fillStyle='#5143363b';ctx.beginPath();ctx.ellipse(216,251,33,5,0,0,Math.PI*2);ctx.fill()
    const h=233,w=h*child.width/child.height
    ctx.drawImage(child,216-w/2,251-h*683/724,w,h)
    ctx.restore()
    const stamp=images[2+keys.indexOf(decoration)]
    ctx.drawImage(stamp,15,13,52,52);ctx.drawImage(stamp,368,222,46,46)
    ctx.fillStyle='#e4c6a3';for(const x of [200,216,232]){ctx.beginPath();ctx.arc(x,279,2,0,Math.PI*2);ctx.fill()}
  }
  let pictures:HTMLImageElement[]|undefined
  void assets.then(images=>{
    if(t.signal.aborted)return
    pictures=images;paint(images);shutter.disabled=full
    if(full)notice.textContent='照片放满啦，带去送给爷爷奶奶吧'
  }).catch(()=>{if(!t.signal.aborted)notice.textContent='相机还没准备好，收起来再试试'})
  t.voice(full?'photoFull':'classPhoto')
  t.clicks((key,button)=>{
    if(packed)return
    if(keys.includes(key as Decoration)&&!captured){
      decoration=key as Decoration
      if(pictures)paint(pictures)
      t.body.querySelectorAll('.photo-stamps button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    }else if(key==='shutter'&&pictures&&!captured&&!full){
      captured=canvas.toDataURL('image/webp',.81)
      t.body.querySelector('.photo-booth')!.classList.add('printed')
      t.body.querySelector('.photo-stamps')!.remove()
      t.body.querySelector('.life-footer')!.innerHTML=control('packPhoto','装照片',sticker('bag',36)+'装书包','class="life-go"')
      t.body.querySelector<HTMLButtonElement>('[data-studio="packPhoto"]')!.focus({preventScroll:true});t.voice('photoReady')
    }else if(key==='packPhoto'&&captured&&t.life.photos.length<photoLimit){
      packed=true;t.life.photos.push(captured);note(t.life,'school','给穿着这套衣服的兔兔拍了照片','classPhoto')
      saveCreation(t,()=>t.done('photoPacked','classPhoto'))
    }
  })
}
