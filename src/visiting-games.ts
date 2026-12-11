import { icon } from './art'
import { actorImage, currentLook, wearOutfit } from './travel-outfit'

const wardrobe = new URL('https://shelllayer.github.io/petal-princess-wardrobe/')
const poetry = new URL('https://shelllayer.github.io/gushi-toybox/')
const poems = [
  {id:'yonge', title:'咏鹅', icon:'🪿'},
  {id:'chunxiao', title:'春晓', icon:'🌸'},
  {id:'jiangnan', title:'江南', icon:'🪷'},
]

export function visitGame(dialog:HTMLDialogElement, kind:'wardrobe'|'poetry', sound:boolean, close:()=>void, dressed:(stay:boolean)=>void) {
  const dress = kind === 'wardrobe'
  const title = dress ? '家庭衣柜' : '背古诗'
  dialog.classList.add('visiting-game')
  dialog.setAttribute('aria-label', title)
  dialog.innerHTML = '<div class="visit-toolbar"><button type="button" data-back-to-room data-guide="'+(dress?'backBedroom':'backSchool')+'">' +
    icon('back',25) + '<img alt="" src="'+import.meta.env.BASE_URL+'tour/'+(dress?'home':'school')+'.webp"><span>' + (dress ? '取消试穿' : '回教室') + '</span></button>' +
    (dress ? '<strong>'+title+'</strong><button type="button" class="wear-here" data-guide="keepDress" disabled>'+icon('check',30)+'穿这套</button>' :
      '<div class="poem-choices" role="group" aria-label="选一首诗">' +
      poems.map(poem => '<button type="button" aria-label="'+poem.title+'" data-poem="' + poem.id + '" data-guide="poem-'+poem.id+'"><span aria-hidden="true">' +
        poem.icon + '</span><b>' + poem.title + '</b></button>').join('') + '</div>') + '</div>' +
    '<div class="visit-status" role="status"><img alt="" src="'+import.meta.env.BASE_URL+'tour/'+(dress?'wardrobe':'poems')+'.webp"><span>正在打开…</span><button type="button" hidden>'+icon('replay',22)+'再试一次</button></div>'
  let frame:HTMLIFrameElement
  const status=dialog.querySelector<HTMLElement>('.visit-status')!
  const retry=status.querySelector('button')!, message=status.querySelector('span')!
  const wear=dialog.querySelector<HTMLButtonElement>('.wear-here')
  let url=new URL(dress ? wardrobe : poetry), timer=0
  let active = true
  function tellVisitor(target:HTMLIFrameElement, message:{type:string;controls?:'parent';classroomBack?:boolean}) {
    const origin=url.origin
    // Dispatch from the host's window task. Same-origin WebKit can report the iframe
    // as the sender when postMessage runs directly inside a load or click handler.
    window.setTimeout(()=>{
      if(active && target===frame)target.contentWindow?.postMessage(message,origin)
    },0)
  }
  function load(){
    frame?.remove();clearTimeout(timer)
    if(wear)wear.disabled=true
    retry.hidden=true;status.hidden=false;message.textContent='正在打开…'
    frame=document.createElement('iframe')
    frame.title=dress ? '花间小公主衣橱' : '古诗小乐园'
    frame.referrerPolicy='origin'
    frame.inert=true
    if(!dress)frame.allow=sound?'microphone; autoplay':'microphone'
    const visitingFrame=frame
    frame.onload=()=>tellVisitor(visitingFrame,{type:dress?'tutu:open-wardrobe':'tutu:open-classroom',controls:'parent',classroomBack:!dress})
    frame.src=url.href;dialog.append(frame)
    timer=window.setTimeout(()=>{message.textContent=dress?'衣柜还没打开':'古诗还没打开';retry.hidden=false},8500)
  }
  retry.onclick=load
  if(wear)wear.onclick=()=>tellVisitor(frame,{type:'tutu:wear-here'})
  const back = dialog.querySelector<HTMLButtonElement>('[data-back-to-room]')!
  back.onclick = close
  function selectPoem(id:string) {
    url=new URL(poetry);url.searchParams.set('tutu','classroom');url.searchParams.set('sound',sound?'on':'off')
    url.searchParams.set('poem',id);load()
    for (const tab of dialog.querySelectorAll<HTMLButtonElement>('[data-poem]')) {
      tab.setAttribute('aria-pressed', String(tab.dataset.poem === id))
    }
  }
  async function receive(event:MessageEvent) {
    if (!active || event.source!==frame.contentWindow || event.origin!==url.origin)return
    if(event.data?.type==='tutu:visit-ready'){
      clearTimeout(timer);status.hidden=true;frame.inert=false;if(wear)wear.disabled=false;return
    }
    if(!dress&&event.data?.type==='tutu:back-to-class'){close();return}
    if(!dress || event.data?.type!=='tutu:wear-outfit')return
    if (await wearOutfit(event.data.portrait,event.data.look,()=>active)) { close(); dressed(event.data.stay === true) }
  }
  window.addEventListener('message',receive)
  if (dress) {
    url.searchParams.set('tutu','wardrobe')
    url.searchParams.set('sound',sound?'on':'off')
    const look=currentLook()
    url.hash = look ? 'look=' + encodeURIComponent(JSON.stringify(look)) : 'portrait=' + encodeURIComponent(actorImage())
    load()
  } else {
    for (const tab of dialog.querySelectorAll<HTMLButtonElement>('[data-poem]')) {
      tab.onclick = () => selectPoem(tab.dataset.poem!)
    }
    selectPoem(poems[0].id)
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
