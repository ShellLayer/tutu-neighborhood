import { child, icon } from './art'
import { sticker, stickerAt } from './stickers'
import { records, radio } from './home-radio'
import { control, type Table } from './studio-controls'
import { note } from './state'
import { stopVoice, type Cue } from './voice'
import { playSong, stopSong } from './music'

function cloud(x:number,y:number,scale:number,color:string){
  return `<path transform="translate(${x} ${y}) scale(${scale})" fill="${color}" d="M1 26C-4 18 3 11 12 12c1-14 20-18 28-8 10-7 23 0 23 10 18-1 19 17 5 18H11Q3 32 1 26Z"/>`
}
function weather(symbol:string){
  if(symbol==='rain')return cloud(1,0,.75,'#cae6de')+'<path d="m15 36-3 6m16-8-3 6m16-2-3 6" stroke="#5e91aa" stroke-width="4" stroke-linecap="round"/>'
  if(symbol==='moon')return '<path d="M37 4c-14 9-10 32 10 32C26 52 6 37 12 20 15 11 25 5 37 4Z" fill="#ffe2a1"/><path d="m48 7 1.6 4 4 .9-4 1.8-1.6 4-1.1-4-4-1.8 4-.9Z" fill="#fff0c4"/>'
  return '<g stroke="#f6cb70" stroke-width="3" stroke-linecap="round"><path d="M28 2v5m0 32v6M7 23H2m46 0h6M9 7l5 5m29 23 4 4M8 39l5-5M46 7l-5 5"/><circle cx="28" cy="23" r="13" fill="#ffe19c"/></g>'
}
function comicPanel(page:number,choice:string){
  const clear=page===3, sky=clear?'#e2efe2':'#dbe8e8'
  const bearX=[301,296,214,259][page],kidX=[48,73,138,169][page]
  const rainbow=clear?['#e69983','#efbd78','#e8d78c','#91b799','#8db4bc'].map((color,i)=>`<path d="M${58+i*6} 134a${128-i*6} ${102-i*5} 0 0 1 ${256-i*12} 0" fill="none" stroke="${color}" stroke-width="6"/>`).join(''):''
  const rain=clear?'':Array.from({length:24},(_,i)=>`<path d="m${(i*71+13)%409} ${(i*37+7)%135} -3 8" stroke="#79a4b0" opacity=".56" stroke-width="2.6" stroke-linecap="round"/>`).join('')
  const tree='<g stroke="#836c51" stroke-width="2.4" stroke-linejoin="round"><path d="m337 178 7-91 16-1 6 92Z" fill="#b68c60"/><path d="m350 119-13-20m16 11 13-16" fill="none"/><path d="M298 81q-2-20 19-25-3-27 24-29 15-15 30 0 25-4 28 20 21 11 10 32 0 19-21 22-17 13-37 1-33 15-53-2-8-10 0-19Z" fill="#8fb799"/><path d="m319 72 8 3 6-5m19-24 8 4 6-5m11 36 6 1 4-4" stroke="#709981" fill="none"/></g>'
  let bear=stickerAt('bear',bearX,119,62)
  if(page===2&&choice==='raincoat')bear+=stickerAt('raincoat',bearX+6,147,50)
  const umbrella=page===2&&choice==='umbrella'?stickerAt('umbrella',kidX+31,78,100,-8):''
  return `<svg class="comic-panel" role="img" aria-label="${['小熊在树下躲雨','兔兔想去接小熊','兔兔和小熊一起走','天空出现了一道彩虹'][page]}" viewBox="0 0 410 206"><rect width="410" height="206" fill="${sky}"/>${rainbow}${cloud(4,11,.94,'#f6f4e6')}${cloud(211,13,.75,'#f4f4e7')}
    <path d="M0 124q55-55 130-11 68-53 142-17 78-37 138-4v114H0Z" fill="#accbb3"/><path d="M0 146q92-43 201-9 109-40 209-7v76H0Z" fill="#d6d9ab"/>
    <path d="M0 186q119-60 243-26 93 26 167-6v52H0Z" fill="#ead1a8"/>${tree}${rain}
    <g fill="#a3c2bb"><ellipse cx="81" cy="186" rx="46" ry="6"/><ellipse cx="325" cy="184" rx="29" ry="3.5"/></g>
    <g transform="translate(${kidX} 94) scale(.97)">${child()}</g>${bear}${umbrella}
    <g stroke="#799777" stroke-width="2" fill="none"><path d="m14 171 4 4 4-9m82-16 4 6 4-5m245 19 3 5 4-7"/></g></svg>`
}
export function comicBook(t:Table){
  let page=0,choice='umbrella',recorded=false
  const captions=['下雨啦','带什么去？','','看，彩虹！']
  function turn(){
    const cue:Cue=page===0?'comicStart':page===1?'comicChoice':page===3?'comicEnd':choice==='umbrella'?'comicUmbrella':'comicCoat'
    const panel=comicPanel(page,choice),caption=page===2?(choice==='umbrella'?'一起撑伞':'穿上雨衣'):captions[page]
    const actions=page===1?`<div class="comic-choices">${control('umbrella','带雨伞',sticker('umbrella',53))}${control('raincoat','带雨衣',sticker('raincoat',53))}</div>`:control(page===3?'again':'next',page===3?'再看一遍':'下一页',page===3?icon('replay',24):'➜')
    t.body.innerHTML=`<div class="storybook-page">${page===1?panel:control(page===3?'again':'next',page===3?'重读漫画':'点图翻页',panel,'class="panel-turn"')}<div class="page-caption">${caption}</div></div>
    <div class="comic-nav">${control('prev','上一页','←',page===0?'disabled':'')}<div class="page-dots" aria-label="第${page+1}页，共4页">${[0,1,2,3].map(i=>`<i class="${page===i?'here':''}"></i>`).join('')}</div>${actions}</div>`
    if(page===3&&!recorded){
      note(t.life,'home',choice==='umbrella'?'和小熊一起撑伞看彩虹':'给小熊穿上雨衣看彩虹','read');t.save();recorded=true
    }
    t.voice(cue)
  }
  t.clicks(key=>{
    if(key==='again'){page=0;recorded=false}
    else if(key==='prev'&&page>0)page--
    else if(page===1&&(key==='umbrella'||key==='raincoat')){choice=key;page++}
    else if(key==='next'&&(page===0||page===2))page++
    else return
    turn()
  })
  turn()
}
function recordArt(index:number){
  const record=records[index]
  return `<svg aria-hidden="true" viewBox="0 0 120 105"><rect x="10" y="5" width="99" height="94" rx="10" fill="${record.color}"/><path d="M13 75q28-28 52-18t39-18v49q0 8-8 8H19q-6 0-6-6Z" fill="#ffefc7" opacity=".32"/><circle cx="60" cy="49" r="35" fill="#445d59"/><g fill="none" stroke="#6b7d6e"><circle cx="60" cy="49" r="30"/><circle cx="60" cy="49" r="25"/></g><circle cx="60" cy="49" r="19" fill="${record.color}"/><g transform="translate(45 36) scale(.54)">${weather(record.symbol)}</g></svg>`
}
export function recordPlayer(t:Table){
  const controls=records.map((record,i)=>control('track'+i,record.name,recordArt(i)+`<span>${record.name}</span>`)).join('')
  const melody=t.life.melody
  const ownSong=melody.length===3?'<div class="life-footer">'+control('melody','听兔兔的小乐队',melody.map(key=>sticker(key,30)).join('')+'小乐队','class="life-go"')+'</div>':''
  t.body.innerHTML=`<div class="record-deck"><div class="deck-disc"></div><div class="tonearm"></div>${control('toggle','播放','▶','class="radio-toggle"')}</div><div class="record-covers">${controls}</div>${ownSong}<p class="studio-notice" role="status"></p>`
  const toggle=t.body.querySelector<HTMLButtonElement>('.radio-toggle')!
  const disc=t.body.querySelector<HTMLElement>('.deck-disc')!,deck=t.body.querySelector<HTMLElement>('.record-deck')!
  function update(){
    const i=radio.selected(),playing=!radio.player.paused&&!radio.player.ended
    disc.innerHTML=`<svg aria-hidden="true" viewBox="0 0 56 48">${weather(records[i].symbol)}</svg>`
    deck.style.setProperty('--label',records[i].color);deck.classList.toggle('playing',playing)
    toggle.setAttribute('aria-label',playing?'暂停':t.sound()?'播放':'开启声音并播放')
    toggle.innerHTML=playing?'Ⅱ':t.sound()?'▶':icon('mute',24)
    t.body.querySelectorAll('.record-covers button').forEach((el,index)=>el.setAttribute('aria-pressed',String(index===i)))
  }
  for(const evt of ['play','pause','ended','emptied'])radio.player.addEventListener(evt,update,{signal:t.signal})
  t.signal.addEventListener('abort',stopSong,{once:true})
  t.clicks(async (key,button)=>{
    if(key==='melody'){
      if(!t.sound())t.enableSound()
      radio.pause();stopVoice();playSong(melody)
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)button.querySelectorAll('svg').forEach((note,i)=>note.animate([{transform:'translateY(0)'},{transform:'translateY(-5px)'},{transform:'translateY(0)'}],{duration:330,delay:i*430}))
      return
    }
    stopSong()
    if(key==='toggle'&&!radio.player.paused){radio.pause();return}
    const index=key.startsWith('track')?Number(key.slice(5)):radio.selected()
    if(!t.sound())t.enableSound()
    stopVoice()
    const ok=await radio.play(index)
    if(!t.signal.aborted){
      t.body.querySelector('.studio-notice')!.textContent=ok?'':'再点一下播放吧'
      update()
    }
  })
  update()
  if(radio.player.paused)t.voice('listenMusic')
}
