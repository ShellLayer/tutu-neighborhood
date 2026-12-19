import { icon } from './art'
import { actorImage, currentLook, wearOutfit } from './travel-outfit'

const wardrobe = new URL('https://shelllayer.github.io/petal-princess-wardrobe/')
const poetry = new URL('https://shelllayer.github.io/gushi-toybox/')
const lessons = [
  {id:'yonge', title:'咏鹅', picture:'yonge-cover', fallback:'🪿'},
  {id:'chunxiao', title:'春晓', picture:'chunxiao-cover', fallback:'🌸'},
  {id:'jiangnan', title:'江南', picture:'jiangnan-cover', fallback:'🪷'},
  {id:'books', title:'更多古诗', picture:'book', fallback:'📚'},
  {id:'garden', title:'百宝园', picture:'sunflower', fallback:'🌻'},
] as const
type Lesson = typeof lessons[number]['id']
let lastPoem:Lesson = 'yonge'

function classroomTools() {
  const buttons = lessons.map(item => {
    const src = import.meta.env.BASE_URL+'tour/'+item.picture+'.webp'
    return `<button type="button" aria-label="${item.title}" data-poem="${item.id}">
      <img alt="" loading="lazy" decoding="async" src="${src}"><b>${item.title}</b>
    </button>`
  })
  return '<div class="poem-choices" role="group" aria-label="选一首诗">' + buttons.join('') +
    '</div><button type="button" class="classroom-sound" disabled></button>'
}

type VisitMessage =
  | {type:'tutu:open-wardrobe'|'tutu:open-classroom';controls:'parent';classroomBack:boolean}
  | {type:'tutu:wear-here'}
  | {type:'tutu:classroom-go';section:Lesson}
  | {type:'tutu:classroom-sound';enabled:boolean}

// The wardrobe and the poetry classroom are separate pages. Starting them while
// the child is still walking around the room means the wardrobe is usually
// ready by the time "换装" is tapped.
let preloaded:{kind:'wardrobe'|'poetry';frame:HTMLIFrameElement;loaded:boolean}|null=null
function visitURL(kind:'wardrobe'|'poetry',sound:boolean){
  const url=new URL(kind==='wardrobe'?wardrobe:poetry)
  url.searchParams.set('tutu',kind==='wardrobe'?'wardrobe':'classroom')
  url.searchParams.set('sound',sound?'on':'off')
  if(kind==='wardrobe'){
    const look=currentLook()
    url.hash=look?'look='+encodeURIComponent(JSON.stringify(look)):'portrait='+encodeURIComponent(actorImage())
  }else{
    url.searchParams.set('poem',lastPoem)
  }
  return url
}
export function preloadVisit(kind:'wardrobe'|'poetry',sound=true){
  if(preloaded?.kind===kind)return
  try{preloaded?.frame.remove()}catch{}
  const frame=document.createElement('iframe')
  frame.title=kind==='wardrobe'?'花间小公主衣橱':'古诗小乐园'
  frame.referrerPolicy='origin'
  if(kind!=='wardrobe')frame.allow='microphone; autoplay'
  frame.style.cssText='position:fixed;left:-9999px;top:0;width:420px;height:640px;opacity:0;pointer-events:none;border:0'
  const entry={kind,frame,loaded:false}
  frame.onload=()=>{entry.loaded=true}
  frame.src=visitURL(kind,sound).href
  document.body.append(frame)
  preloaded=entry
}

export function visitGame(dialog:HTMLDialogElement, kind:'wardrobe'|'poetry', sound:boolean, close:()=>void,
  dressed:(stay:boolean)=>void, changeSound:(enabled:boolean)=>void) {
  const dress = kind === 'wardrobe'
  const title = dress ? '家庭衣柜' : '背古诗'
  dialog.classList.add('visiting-game')
  dialog.setAttribute('aria-label', title)
  dialog.innerHTML = '<div class="visit-toolbar'+(dress?'':' classroom-tools')+'"><button type="button" data-back-to-room aria-label="'+(dress?'取消试穿':'回教室')+'"'+(dress?' data-guide="backBedroom"':'')+'>' +
    icon('back',25) + '<img alt="" decoding="async" src="'+import.meta.env.BASE_URL+'tour/'+(dress?'home':'school')+'.webp"><span>' + (dress ? '取消试穿' : '回教室') + '</span></button>' +
    (dress ? '<strong>'+title+'</strong><button type="button" class="wear-here" data-guide="keepDress" disabled>'+icon('check',30)+'穿这套</button>' : classroomTools()) + '</div>' +
    '<div class="visit-status" role="status"><img alt="" decoding="async" src="'+import.meta.env.BASE_URL+'tour/'+(dress?'wardrobe':'poems')+'.webp"><span>正在打开…</span><button type="button" hidden>'+icon('replay',22)+'再试一次</button></div>'
  let frame:HTMLIFrameElement
  const status=dialog.querySelector<HTMLElement>('.visit-status')!
  const retry=status.querySelector('button')!, message=status.querySelector('span')!
  const wear=dialog.querySelector<HTMLButtonElement>('.wear-here')
  const volume=dialog.querySelector<HTMLButtonElement>('.classroom-sound')
  const tabs=dialog.querySelectorAll<HTMLButtonElement>('[data-poem]')
  const url=new URL(dress ? wardrobe : poetry)
  let timer=0
  let active=true, connected=false, resting=false
  let current=''
  function tellVisitor(target:HTMLIFrameElement, message:VisitMessage) {
    const origin=url.origin
    // Post from the host task: same-origin WebKit can otherwise attribute the message to the frame.
    window.setTimeout(()=>{
      if(active && target===frame)target.contentWindow?.postMessage(message,origin)
    },0)
  }
  function greet(target:HTMLIFrameElement) {
    tellVisitor(target,{type:dress?'tutu:open-wardrobe':'tutu:open-classroom',controls:'parent',classroomBack:!dress})
  }
  function updateVolume(){
    if(!volume)return
    volume.setAttribute('aria-label',sound?'关闭古诗声音':'开启古诗声音')
    volume.setAttribute('aria-pressed',String(sound))
    volume.innerHTML=icon(sound?'sound':'mute',25)
    volume.disabled=!connected || resting
  }
  function setSound(enabled:boolean) {
    if(!connected || resting || sound===enabled)return
    sound=enabled
    url.searchParams.set('sound',sound?'on':'off')
    changeSound(sound)
    updateVolume()
    tellVisitor(frame,{type:'tutu:classroom-sound',enabled})
  }
  function markPage(section:string) {
    current=section
    const label=lessons.some(item=>item.id===section)?section:'books'
    for(const tab of tabs){
      tab.setAttribute('aria-pressed',String(tab.dataset.poem===label))
      tab.disabled=resting
    }
    if(section==='yonge' || section==='chunxiao' || section==='jiangnan')lastPoem=section
  }
  function load(){
    frame?.remove();clearTimeout(timer)
    connected=false
    updateVolume()
    if(wear)wear.disabled=true
    retry.hidden=true;status.hidden=false;message.textContent='正在打开…'
    const reusable=preloaded?.kind===(dress?'wardrobe':'poetry')?preloaded:null
    preloaded=null
    frame=reusable?.frame??document.createElement('iframe')
    frame.title=dress ? '花间小公主衣橱' : '古诗小乐园'
    frame.referrerPolicy='origin'
    frame.inert=true
    frame.style.cssText=''
    if(!dress)frame.allow='microphone; autoplay'
    const visitingFrame=frame
    frame.onload=()=>greet(visitingFrame)
    if(!reusable?.loaded)frame.src=url.href
    dialog.append(frame)
    if(reusable?.loaded)greet(visitingFrame)
    timer=window.setTimeout(()=>{message.textContent=dress?'衣柜还没打开':'古诗还没打开';retry.hidden=false},8500)
  }
  retry.onclick=load
  if(wear)wear.onclick=()=>tellVisitor(frame,{type:'tutu:wear-here'})
  if(volume)volume.onclick=()=>setSound(!sound)
  const back = dialog.querySelector<HTMLButtonElement>('[data-back-to-room]')!
  back.onclick = close
  function select(section:Lesson) {
    if(resting || (section===current && !frame?.inert))return
    markPage(section)
    url.search=''
    url.searchParams.set('tutu','classroom')
    url.searchParams.set('sound',sound?'on':'off')
    if(section==='garden')url.searchParams.set('view','garden')
    else if(section!=='books')url.searchParams.set('poem',section)
    // A live page keeps audio authorization, the eye-care timer and local progress across lessons.
    if(connected)tellVisitor(frame,{type:'tutu:classroom-go',section})
    else load()
  }
  async function receive(event:MessageEvent) {
    if (!active || event.source!==frame.contentWindow || event.origin!==url.origin)return
    const data=event.data
    if(!dress && data?.type==='tutu:classroom-online'){greet(frame);return}
    if(data?.type==='tutu:visit-ready'){
      clearTimeout(timer)
      status.hidden=true
      frame.inert=false
      if(wear)wear.disabled=false
      connected=!dress && data.classroomNavigation===true
      updateVolume()
      return
    }
    if(!dress && data?.type==='tutu:back-to-class'){close();return}
    if(connected && data?.type==='tutu:classroom-state' && typeof data.section==='string'){
      resting=data.resting===true
      markPage(data.section)
      updateVolume()
      return
    }
    if(connected && data?.type==='tutu:enable-sound'){setSound(true);return}
    if(!dress || data?.type!=='tutu:wear-outfit')return
    if (await wearOutfit(data.portrait,data.look,()=>active)) { close(); dressed(data.stay === true) }
  }
  window.addEventListener('message',receive)
  if (dress) {
    url.searchParams.set('tutu','wardrobe')
    url.searchParams.set('sound',sound?'on':'off')
    const look=currentLook()
    url.hash = look ? 'look=' + encodeURIComponent(JSON.stringify(look)) : 'portrait=' + encodeURIComponent(actorImage())
    load()
  } else {
    for (const tab of tabs) {
      const item=lessons.find(item=>item.id===tab.dataset.poem)!
      const picture=tab.querySelector('img')!
      picture.onerror=()=>{
        const fallback=document.createElement('span')
        fallback.setAttribute('aria-hidden','true')
        fallback.textContent=item.fallback
        picture.replaceWith(fallback)
      }
      tab.onclick=()=>select(item.id)
    }
    select(lastPoem)
  }
  dialog.showModal()
  back.focus({preventScroll:true})
  return () => {
    active = false;clearTimeout(timer)
    window.removeEventListener('message', receive)
    frame.onload = null
    frame.remove()
    dialog.classList.remove('visiting-game')
    dialog.removeAttribute('aria-label')
  }
}
