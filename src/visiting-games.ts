import { icon } from './art'
import { actorImage, currentLook, wearOutfit } from './travel-outfit'

const wardrobe = new URL('https://shelllayer.github.io/petal-princess-wardrobe/')
const poetry = new URL('https://shelllayer.github.io/gushi-toybox/')
const poems = [
  {id:'yonge', title:'咏鹅', icon:'🪿'},
  {id:'chunxiao', title:'春晓', icon:'🌸'},
  {id:'jiangnan', title:'江南', icon:'🪷'},
]

export function visitGame(dialog:HTMLDialogElement, kind:'wardrobe'|'poetry', close:()=>void, dressed:(stay:boolean)=>void) {
  const dress = kind === 'wardrobe'
  const title = dress ? '家庭衣柜' : '背古诗'
  dialog.classList.add('visiting-game')
  dialog.setAttribute('aria-label', title)
  dialog.innerHTML = '<div class="visit-toolbar"><button type="button" data-back-to-room>' +
    icon('back',20) + (dress ? '回卧室' : '回教室') + '</button><strong>' + title + '</strong></div>' +
    (dress ? '' : '<div class="poem-choices" role="group" aria-label="选一首诗">' +
      poems.map(poem => '<button type="button" data-poem="' + poem.id + '"><span aria-hidden="true">' +
        poem.icon + '</span>' + poem.title + '</button>').join('') + '</div>') +
    '<iframe referrerpolicy="origin" title="' + (dress ? '花间小公主衣橱' : '古诗小乐园') + '"></iframe>'
  const frame = dialog.querySelector('iframe')!
  const back = dialog.querySelector<HTMLButtonElement>('[data-back-to-room]')!
  let active = true
  back.onclick = close
  function selectPoem(id:string) {
    const url = new URL(poetry)
    url.searchParams.set('poem', id)
    frame.src = url.href
    for (const tab of dialog.querySelectorAll<HTMLButtonElement>('[data-poem]')) {
      tab.setAttribute('aria-pressed', String(tab.dataset.poem === id))
    }
  }
  async function receive(event:MessageEvent) {
    if (!active || !dress || event.source !== frame.contentWindow ||
        event.origin !== wardrobe.origin || event.data?.type !== 'tutu:wear-outfit') return
    if (await wearOutfit(event.data.portrait,event.data.look,()=>active)) { close(); dressed(event.data.stay === true) }
  }
  if (dress) {
    frame.onload = () => frame.contentWindow?.postMessage({type:'tutu:open-wardrobe'}, wardrobe.origin)
    const url = new URL(wardrobe)
    url.searchParams.set('tutu','wardrobe')
    const look=currentLook()
    url.hash = look ? 'look=' + encodeURIComponent(JSON.stringify(look)) : 'portrait=' + encodeURIComponent(actorImage())
    frame.src = url.href
    window.addEventListener('message', receive)
  } else {
    frame.allow = 'microphone'
    for (const tab of dialog.querySelectorAll<HTMLButtonElement>('[data-poem]')) {
      tab.onclick = () => selectPoem(tab.dataset.poem!)
    }
    selectPoem(poems[0].id)
  }
  dialog.showModal()
  back.focus({preventScroll:true})
  return () => {
    active = false
    window.removeEventListener('message', receive)
    frame.onload = null
    frame.remove()
    dialog.classList.remove('visiting-game')
    dialog.removeAttribute('aria-label')
  }
}
