import { child, icon } from './art'
import { sticker } from './stickers'
import { shopArt } from './shop-art'
import { tourURL } from './tour-art'
import { radio } from './home-radio'
import { control, type Table } from './studio-controls'
import { note } from './state'
import { stopVoice, type Cue } from './voice'
import { playSong, stopSong } from './music'
import { playFoley } from './foley'
import {
  addLocalFiles,
  addOnlineTrack,
  addUrlTrack,
  listTracks,
  quickQueries,
  removeCustomTrack,
  resolveTrackUrl,
  searchFreeSongs,
  type SearchSong,
  type Track,
  type TrackSymbol,
} from './music-library'

const esc = (text: string) =>
  text.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]!))

function cloud(x:number,y:number,scale:number,color:string){
  return `<path transform="translate(${x} ${y}) scale(${scale})" fill="${color}" d="M1 26C-4 18 3 11 12 12c1-14 20-18 28-8 10-7 23 0 23 10 18-1 19 17 5 18H11Q3 32 1 26Z"/>`
}
function weather(symbol:TrackSymbol|string){
  if(symbol==='rain')return cloud(1,0,.75,'#cae6de')+'<path d="m15 36-3 6m16-8-3 6m16-2-3 6" stroke="#5e91aa" stroke-width="4" stroke-linecap="round"/>'
  if(symbol==='moon')return '<path d="M37 4c-14 9-10 32 10 32C26 52 6 37 12 20 15 11 25 5 37 4Z" fill="#ffe2a1"/><path d="m48 7 1.6 4 4 .9-4 1.8-1.6 4-1.1-4-4-1.8 4-.9Z" fill="#fff0c4"/>'
  if(symbol==='note')return '<path d="M22 36V12l20-4v22" fill="none" stroke="#fff7df" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="17" cy="36" rx="6.5" ry="4.8" fill="#ffe29c"/><ellipse cx="37" cy="31" rx="6.5" ry="4.8" fill="#ffe29c"/>'
  if(symbol==='star')return '<path d="m28 4 6.2 13 14.3 1.8-10.5 9.8 2.8 14.2L28 36 15.2 42.8 18 28.6 7.5 18.8 21.8 17Z" fill="#ffe49e" stroke="#f2ba54" stroke-width="2" stroke-linejoin="round"/>'
  return '<g stroke="#f6cb70" stroke-width="3" stroke-linecap="round"><path d="M28 2v5m0 32v6M7 23H2m46 0h6M9 7l5 5m29 23 4 4M8 39l5-5M46 7l-5 5"/><circle cx="28" cy="23" r="13" fill="#ffe19c"/></g>'
}

type StoryOption = { id: string; label: string; emoji: string; actionText: string; diaryText: string; propEmoji: string }
type StoryBook = {
  id: string
  title: string
  coverEmoji: string
  color: string
  sky: [string, string]
  hills: [string, string, string]
  friendEmoji: string
  mood: 'rain' | 'night' | 'autumn' | 'beach' | 'kitchen' | 'pond' | 'sky' | 'garden' | 'snow'
  captions: [string, string, string]
  aria: [string, string, string, string]
  options: [StoryOption, StoryOption]
}

const stories: StoryBook[] = [
  {
    id: 'rain', title: '小熊等雨停', coverEmoji: '☔', color: '#8ab4bc',
    sky: ['#dbe8e8', '#e2efe2'], hills: ['#accbb3', '#d6d9ab', '#ead1a8'],
    friendEmoji: '🐻', mood: 'rain',
    captions: ['下雨啦', '带什么去？', '看，彩虹！'],
    aria: ['小熊在树下躲雨', '兔兔想去接小熊', '兔兔和小熊一起走', '天空出现了一道彩虹'],
    options: [
      { id: 'umbrella', label: '带雨伞', emoji: '☂️', actionText: '一起撑伞', diaryText: '和小熊一起撑伞看彩虹', propEmoji: '☂️' },
      { id: 'raincoat', label: '带雨衣', emoji: '🧥', actionText: '穿上雨衣', diaryText: '给小熊穿上雨衣看彩虹', propEmoji: '🧥' },
    ],
  },
  {
    id: 'moon', title: '寻找小月亮', coverEmoji: '🌙', color: '#6b6ca3',
    sky: ['#383d6e', '#2d3563'], hills: ['#55658e', '#6f7fa3', '#8c99b3'],
    friendEmoji: '🦉', mood: 'night',
    captions: ['月亮躲进云里啦', '拿什么去找它？', '月亮笑眯眯出来啦！'],
    aria: ['夜空里月亮躲在白云后面', '兔兔准备工具找月亮', '兔兔和小猫头鹰一起找月亮', '萤火虫和月亮一起闪闪发光'],
    options: [
      { id: 'scope', label: '望远镜', emoji: '🔭', actionText: '透过望远镜找到啦', diaryText: '用望远镜在夜空找到了小月亮', propEmoji: '🔭' },
      { id: 'lantern', label: '小灯笼', emoji: '🏮', actionText: '提着灯笼照亮云朵', diaryText: '提着小灯笼找到了害羞的小月亮', propEmoji: '🏮' },
    ],
  },
  {
    id: 'apple', title: '刺猬的苹果车', coverEmoji: '🍎', color: '#d87b5e',
    sky: ['#f7e4c5', '#fae9c8'], hills: ['#d8b97c', '#e6ca8d', '#efd9a9'],
    friendEmoji: '🦔', mood: 'autumn',
    captions: ['红苹果滚满地啦', '用什么帮它装？', '一起分享苹果派！'],
    aria: ['秋天果园里小刺猬的苹果滚了一地', '兔兔选工具帮刺猬收苹果', '兔兔和小刺猬装满红苹果', '大家一起开心吃苹果派'],
    options: [
      { id: 'wagon', label: '小推车', emoji: '🛒', actionText: '推着满满苹果车', diaryText: '用小推车帮小刺猬运回红苹果', propEmoji: '🛒' },
      { id: 'basket', label: '大菜篮', emoji: '🧺', actionText: '提着香甜大苹果篮', diaryText: '用大菜篮帮小刺猬装满红苹果', propEmoji: '🧺' },
    ],
  },
  {
    id: 'shell', title: '海边的小贝壳', coverEmoji: '🐚', color: '#5fa8c4',
    sky: ['#cdeaf5', '#d9f0fa'], hills: ['#82c5dd', '#9cd4e6', '#f4dfa8'],
    friendEmoji: '🐢', mood: 'beach',
    captions: ['沙滩上有亮晶晶的贝壳', '挑哪一颗送海龟？', '海边城堡搭好啦！'],
    aria: ['兔兔来到金色海滩遇到小海龟', '兔兔挑选最漂亮的贝壳', '兔兔把贝壳送给小海龟听海声', '海滩上搭起漂亮的贝壳城堡'],
    options: [
      { id: 'conch', label: '粉海螺', emoji: '🐚', actionText: '听见海浪唱歌啦', diaryText: '在海边送给小海龟一只会唱歌的海螺', propEmoji: '🐚' },
      { id: 'starfish', label: '小海星', emoji: '⭐', actionText: '小海龟开心跳起来', diaryText: '在海边和小海龟一起找到亮晶晶的海星', propEmoji: '⭐' },
    ],
  },
  {
    id: 'bread', title: '彩虹面包房', coverEmoji: '🥐', color: '#d89b52',
    sky: ['#fae8cd', '#fff0d8'], hills: ['#ebd2ac', '#f3dfbe', '#e5c18c'],
    friendEmoji: '🐱', mood: 'kitchen',
    captions: ['面包烤得香喷喷', '给面包加什么味道？', '开一场甜蜜茶话会！'],
    aria: ['面包房飘出刚出炉的面包香味', '兔兔挑选香甜的涂抹酱', '兔兔和小猫一起给面包抹果酱', '大家围坐一起品尝美味面包'],
    options: [
      { id: 'jam', label: '草莓酱', emoji: '🍓', actionText: '抹上粉红草莓酱', diaryText: '在彩虹面包房和小猫吃了草莓酱面包', propEmoji: '🍓' },
      { id: 'honey', label: '小蜂蜜', emoji: '🍯', actionText: '淋上金黄甜蜂蜜', diaryText: '在彩虹面包房和小猫吃了蜂蜜小面包', propEmoji: '🍯' },
    ],
  },
  {
    id: 'frog', title: '青蛙音乐会', coverEmoji: '🐸', color: '#6ba876',
    sky: ['#d7eedc', '#e6f5e4'], hills: ['#8ec4a8', '#a9d6bf', '#c9e0b2'],
    friendEmoji: '🐸', mood: 'pond',
    captions: ['小青蛙想开音乐会', '拿什么乐器伴奏？', '池塘里响起大合唱！'],
    aria: ['月牙池荷叶上小青蛙准备唱歌', '兔兔选一件乐器给青蛙伴奏', '兔兔和小青蛙一起欢快演奏', '满池塘音符飞舞大合唱'],
    options: [
      { id: 'drum', label: '小红鼓', emoji: '🥁', actionText: '咚咚咚敲起小鼓', diaryText: '敲小红鼓陪池塘小青蛙开音乐会', propEmoji: '🥁' },
      { id: 'bell', label: '小铃铛', emoji: '🔔', actionText: '叮叮当摇起铃铛', diaryText: '摇小铃铛陪池塘小青蛙开音乐会', propEmoji: '🔔' },
    ],
  },
  {
    id: 'kite', title: '风筝飞高高', coverEmoji: '🪁', color: '#e28868',
    sky: ['#c9e6f6', '#d8effa'], hills: ['#b5d69f', '#c8e0ad', '#dfdfb0'],
    friendEmoji: '🐶', mood: 'sky',
    captions: ['草地上吹来软软的风', '放哪一只风筝呢？', '风筝飞到白云边啦！'],
    aria: ['绿草坪上微风轻轻吹过', '兔兔挑选喜欢的风筝', '兔兔和小狗迎着风拉线奔跑', '风筝高高飞在蓝天白云间'],
    options: [
      { id: 'butterfly', label: '蝴蝶风筝', emoji: '🦋', actionText: '彩蝶风筝飞起来', diaryText: '和小狗在草地上放飞了蝴蝶风筝', propEmoji: '🦋' },
      { id: 'fish', label: '小鱼风筝', emoji: '🐠', actionText: '小鱼风筝游蓝天', diaryText: '和小狗在草地上放飞了小鱼风筝', propEmoji: '🐠' },
    ],
  },
  {
    id: 'sprout', title: '勇敢的小树苗', coverEmoji: '🌱', color: '#7ea862',
    sky: ['#dff0db', '#eaf6de'], hills: ['#b6d49f', '#cde0a9', '#e2d7a7'],
    friendEmoji: '🐤', mood: 'garden',
    captions: ['花园里有棵小嫩芽', '先帮它做什么呢？', '长成开满花的大树啦！'],
    aria: ['兔兔在花园发现一棵小小的树苗', '兔兔想办法照顾小树苗', '小树苗喝饱水晒太阳努力长高', '大树开满花朵引来小鸟唱歌'],
    options: [
      { id: 'water', label: '浇浇水', emoji: '🚿', actionText: '哗啦啦喝饱清泉水', diaryText: '给小树苗浇水看它长成开满花的大树', propEmoji: '💧' },
      { id: 'sun', label: '晒暖阳', emoji: '☀️', actionText: '暖洋洋晒晒太阳', diaryText: '陪小树苗晒太阳等小鸟飞来唱歌', propEmoji: '☀️' },
    ],
  },
  {
    id: 'snow', title: '下雪啦', coverEmoji: '❄️', color: '#7fa6c4',
    sky: ['#dfeaf2', '#eef5f8'], hills: ['#cfdbe4', '#e3ecf1', '#f4f8f9'],
    friendEmoji: '🐧', mood: 'snow',
    captions: ['雪花飘下来啦', '穿什么出门玩雪？', '小雪人堆好啦！'],
    aria: ['窗外飘起洁白的雪花', '兔兔挑选暖和的出门衣物', '兔兔和小企鹅在雪地里堆雪人', '小雪人戴着围巾笑眯眯'],
    options: [
      { id: 'coat', label: '厚外套', emoji: '🧥', actionText: '穿上外套堆雪人', diaryText: '穿上厚外套和小企鹅堆了一个小雪人', propEmoji: '🧥' },
      { id: 'scarf', label: '红围巾', emoji: '🧣', actionText: '围上围巾暖乎乎', diaryText: '围着红围巾和小企鹅在雪地里打雪仗', propEmoji: '🧣' },
    ],
  },
  {
    id: 'train', title: '小火车运果子', coverEmoji: '🚂', color: '#c98a52',
    sky: ['#f3e6cc', '#faeed6'], hills: ['#d8bc8c', '#e6cfa4', '#f0dfb8'],
    friendEmoji: '🐿️', mood: 'autumn',
    captions: ['果子熟透啦', '用谁把果子运回家？', '小火车鸣笛出发！'],
    aria: ['秋天果园里果子挂满枝头', '兔兔挑选运果子的车', '兔兔和小松鼠把果子装上车', '小火车载着果子开回树屋'],
    options: [
      { id: 'cart', label: '小货车', emoji: '🚃', actionText: '推着货车运果子', diaryText: '用小货车帮小松鼠把果子运回家', propEmoji: '🚃' },
      { id: 'basket', label: '大果篮', emoji: '🧺', actionText: '提着果篮装满香果', diaryText: '用大果篮帮小松鼠装满香甜果子', propEmoji: '🧺' },
    ],
  },
  {
    id: 'firefly', title: '萤火虫小灯', coverEmoji: '🪰', color: '#5f6fa8',
    sky: ['#2f3564', '#272e59'], hills: ['#4f5e86', '#68779c', '#8a93ad'],
    friendEmoji: '🦔', mood: 'night',
    captions: ['天黑了，路看不清', '拿什么照亮小路？', '萤火虫排成小灯笼！'],
    aria: ['夜晚的小路黑黑的', '兔兔挑选照亮小路的工具', '兔兔和小刺猬提着灯往前走', '一群萤火虫把小路照得亮亮的'],
    options: [
      { id: 'jar', label: '玻璃小罐', emoji: '🫙', actionText: '装进点点萤火虫', diaryText: '用玻璃小罐装萤火虫照亮回家的小路', propEmoji: '🫙' },
      { id: 'torch', label: '小手电', emoji: '🔦', actionText: '打开手电照照亮', diaryText: '用小手电和小刺猬找到回家的路', propEmoji: '🔦' },
    ],
  },
  {
    id: 'rainbow', title: '雨后的彩虹桥', coverEmoji: '🌈', color: '#6fa8c9',
    sky: ['#cfe8f4', '#e2f3fa'], hills: ['#a9d3bd', '#c8e3c2', '#f0dfae'],
    friendEmoji: '🐢', mood: 'beach',
    captions: ['雨停啦，太阳出来啦', '用什么接住彩虹？', '彩虹桥搭到海边啦！'],
    aria: ['雨后天空出现一道彩虹', '兔兔挑选接彩虹的小工具', '兔兔和小海龟在沙滩上追彩虹', '彩虹桥一直搭到大海边'],
    options: [
      { id: 'mirror', label: '小镜子', emoji: '🪞', actionText: '镜子里映出彩虹', diaryText: '用小镜子把彩虹映在沙滩上', propEmoji: '🪞' },
      { id: 'bubble', label: '泡泡水', emoji: '🫧', actionText: '吹出彩虹泡泡', diaryText: '和小海龟吹出装满彩虹的泡泡', propEmoji: '🫧' },
    ],
  },
]

type StoryWeather = 'rain' | 'snow' | 'fireflies' | 'notes' | 'petals' | 'bubbles' | 'none'

const storyFriends: Record<string, string> = {
  rain: 'teddy', moon: 'owl', apple: 'hedgehog', shell: 'turtle', bread: 'cat', frog: 'frog',
  kite: 'dog', sprout: 'chick', snow: 'penguin', train: 'squirrel', firefly: 'hedgehog', rainbow: 'turtle',
}
const storyWeather: Record<string, StoryWeather> = {
  rain: 'rain', moon: 'fireflies', apple: 'petals', shell: 'bubbles', bread: 'none', frog: 'notes',
  kite: 'none', sprout: 'petals', snow: 'snow', train: 'petals', firefly: 'fireflies', rainbow: 'bubbles',
}
const storyProps: Record<string, string> = {
  umbrella: 'umbrella', raincoat: 'raincoat', scope: 'telescope', lantern: 'lantern', wagon: 'wagon',
  basket: 'basket', conch: 'conch', starfish: 'starfish', jam: 'jam', drum: 'redDrum', bell: 'bell',
  butterfly: 'butterfly', fish: 'goldfish', water: 'watering', sun: 'sunflower', coat: 'raincoat',
  scarf: 'scarf', cart: 'cart', jar: 'jar', torch: 'lantern', mirror: 'mirrorIcon', bubble: 'bubbles',
  honey: 'honey',
}

function weatherBits(kind: StoryWeather) {
  if (kind === 'none') return ''
  const count = { rain: 26, snow: 22, fireflies: 16, notes: 10, petals: 14, bubbles: 12 }[kind]
  return '<span class="story-weather story-w-' + kind + '" aria-hidden="true">' +
    Array.from({ length: count }, (_, i) => {
      const left = (i * 37 + 9) % 100
      const delay = ((i * 17) % 23) / 10
      const dur = 0.9 + ((i * 7) % 13) / 10
      return `<i style="left:${left}%;animation-delay:-${delay}s;animation-duration:${dur.toFixed(2)}s"></i>`
    }).join('') + '</span>'
}

function storyPanel(story: StoryBook, page: number, choiceId: string) {
  const picked = story.options.find(opt => opt.id === choiceId) ?? story.options[0]
  const friend = storyFriends[story.id] ?? 'teddy'
  const weather = storyWeather[story.id] ?? 'none'
  const propArt = storyProps[picked.id]
  const prop = page === 2 && propArt
    ? `<img class="story-prop" alt="" draggable="false" src="${tourURL(propArt)}">`
    : ''
  const cheer = page === 3
    ? '<span class="story-cheer" aria-hidden="true">' + [0, 1, 2, 3, 4, 5].map(i =>
        `<i style="left:${18 + i * 13}%;top:${12 + (i % 3) * 14}%;animation-delay:${(i * 0.37).toFixed(2)}s">✦</i>`).join('') + '</span>'
    : ''
  return `<span class="story-stage story-enter" role="img" aria-label="${esc(story.aria[page])}">
    <img class="story-bg" alt="" draggable="false" decoding="async" src="${import.meta.env.BASE_URL}stories/${story.id}-${page}.webp">
    ${weatherBits(weather)}
    <img class="story-friend" alt="" draggable="false" src="${tourURL(friend)}">
    <span class="story-tutu"><svg viewBox="-20 -10 110 112" aria-hidden="true">${child()}</svg></span>
    ${prop}${cheer}
  </span>`
}

export function comicBook(t:Table){
  let storyIndex=0, page=0, choice=stories[0].options[0].id, recorded=false
  let swallowedClick=false
  function turn(){
    const previous=document.activeElement instanceof HTMLElement&&t.body.contains(document.activeElement)?document.activeElement.dataset.studio:undefined
    const story=stories[storyIndex]
    const picked=story.options.find(opt=>opt.id===choice)??story.options[0]
    const panel=storyPanel(story,page,choice)
    const caption=page===2?picked.actionText:story.captions[page===3?2:page]
    const shelf=`<div class="story-shelf" role="tablist" aria-label="选一本故事书">${stories.map((item,i)=>
      control('book'+i,item.title,`<img class="story-cover" alt="" loading="lazy" decoding="async" src="${import.meta.env.BASE_URL}stories/covers/${item.id}.webp"><span>${item.title}</span>`,
        `class="story-tab" role="tab" style="--book:${item.color}" aria-selected="${i===storyIndex}" tabindex="${i===storyIndex?0:-1}"`)
    ).join('')}</div>`
    const choiceButtons=story.options.map(opt=>{
      const art=story.id==='rain'&&(opt.id==='umbrella'||opt.id==='raincoat')?sticker(opt.id,50):`<span class="story-opt-art">${shopArt(storyProps[opt.id] ?? opt.emoji)}</span>`
      return control(opt.id,opt.label,art+'<small>'+opt.label+'</small>','class="story-opt"')
    }).join('')
    const actions=page===1?`<div class="comic-choices">${choiceButtons}</div>`:control(page===3?'again':'next',page===3?'再看一遍':'下一页',page===3?icon('replay',24):'➜')
    t.body.innerHTML=`${shelf}<div class="storybook-page">${page===1?panel:control(page===3?'again':'next',page===3?'重读漫画':'点图翻页',panel,'class="panel-turn"')}<div class="page-caption" aria-live="polite">${esc(caption)}</div></div>
    <div class="comic-nav">${control('prev','上一页','←',page===0?'disabled':'')}<div class="page-dots" role="img" aria-label="第${page+1}页，共4页">${[0,1,2,3].map(i=>`<i class="${page===i?'here':''}"></i>`).join('')}</div>${actions}</div>`
    if(page===3&&!recorded){
      note(t.life,'home',picked.diaryText,'read');t.save();recorded=true
      playFoley('sparkle',t.sound())
    }
    const cue = (page===0?`story-${story.id}-0`:page===1?`story-${story.id}-pick`:page===2?`story-${story.id}-${choice}`:`story-${story.id}-3`) as Cue
    t.voice(cue)
    const same=previous?t.body.querySelector<HTMLButtonElement>('[data-studio="'+previous+'"]'):undefined
    const fallback=t.body.querySelector<HTMLButtonElement>('.panel-turn,.story-opt,.story-tab')
    ;(same??fallback)?.focus({preventScroll:true})
  }
  let swipeStart:{x:number;y:number}|undefined
  t.body.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'&&event.button!==0)return
    if(!(event.target as Element).closest('.storybook-page'))return
    swallowedClick=false
    swipeStart={x:event.clientX,y:event.clientY}
  },{signal:t.signal})
  t.body.addEventListener('pointerup',event=>{
    if(!swipeStart)return
    const dx=event.clientX-swipeStart.x,dy=event.clientY-swipeStart.y
    swipeStart=undefined
    if(Math.abs(dx)<54||Math.abs(dx)<Math.abs(dy)*1.25||page===1)return
    swallowedClick=true
    window.setTimeout(()=>{swallowedClick=false},400)
    if(dx<0){
      if(page===0||page===2){t.body.dataset.turn='next';page++;turn()}
      else if(page===3){t.body.dataset.turn='next';page=0;recorded=false;turn()}
    }else if(page>0){t.body.dataset.turn='prev';page--;turn()}
  },{signal:t.signal})
  t.body.addEventListener('pointercancel',()=>{swipeStart=undefined},{signal:t.signal})
  t.body.addEventListener('keydown',event=>{
    const tab=(event.target as Element).closest<HTMLButtonElement>('.story-tab')
    if(!tab)return
    const tabs=[...t.body.querySelectorAll<HTMLButtonElement>('.story-tab')]
    const current=tabs.indexOf(tab)
    let next=-1
    if(event.key==='ArrowRight')next=(current+1)%tabs.length
    else if(event.key==='ArrowLeft')next=(current-1+tabs.length)%tabs.length
    else if(event.key==='Home')next=0
    else if(event.key==='End')next=tabs.length-1
    if(next<0)return
    event.preventDefault()
    tabs[next].focus({preventScroll:true})
  },{signal:t.signal})
  t.clicks(key=>{
    if(swallowedClick){swallowedClick=false;return}
    if(key.startsWith('book')){
      const nextIdx=Number(key.slice(4))
      if(Number.isInteger(nextIdx)&&stories[nextIdx]){
        storyIndex=nextIdx;page=0;choice=stories[nextIdx].options[0].id;recorded=false
        playFoley('fabric',t.sound())
        turn()
      }
      return
    }
    const story=stories[storyIndex]
    if(key==='again'){page=0;recorded=false;playFoley('fabric',t.sound())}
    else if(key==='prev'&&page>0){page--;playFoley('fabric',t.sound())}
    else if(page===1&&story.options.some(opt=>opt.id===key)){choice=key;page++;playFoley('snap',t.sound())}
    else if(key==='next'&&(page===0||page===2)){page++;playFoley('fabric',t.sound())}
    else return
    turn()
  })
  turn()
}

function recordArt(track:Track){
  if(track.cover){
    return `<div class="record-cover-photo" style="--label:${track.color}"><img alt="" loading="lazy" decoding="async" src="${esc(track.cover)}"></div>`
  }
  if(track.source==='builtin'){
    return `<div class="record-cover-photo" style="--label:${track.color}"><img alt="" loading="eager" decoding="async" src="${tourURL('cover-'+track.id)}"></div>`
  }
  return `<svg aria-hidden="true" viewBox="0 0 120 105"><rect x="10" y="5" width="99" height="94" rx="10" fill="${track.color}"/><path d="M13 75q28-28 52-18t39-18v49q0 8-8 8H19q-6 0-6-6Z" fill="#ffefc7" opacity=".32"/><circle cx="60" cy="49" r="35" fill="#445d59"/><g fill="none" stroke="#6b7d6e"><circle cx="60" cy="49" r="30"/><circle cx="60" cy="49" r="25"/></g><circle cx="60" cy="49" r="19" fill="${track.color}"/><g transform="translate(45 36) scale(.54)">${weather(track.symbol)}</g></svg>`
}

export function recordPlayer(t:Table){
  let tracks=listTracks()
  let selectedId=tracks.some(item=>item.id===radio.currentId())?radio.currentId():tracks[0].id
  let drawer:'none'|'search'|'import'='none'
  let searchResults:SearchSong[]=[]
  let searchStatus=''
  let searching=false
  let searchController:AbortController|undefined
  const melody=t.life.melody
  const ownSong=melody.length===3?'<div class="life-footer">'+control('melody','听兔兔的小乐队',melody.map(key=>sticker(key,30)).join('')+'小乐队','class="life-go"')+'</div>':''

  t.body.innerHTML=`<div class="record-deck"><div class="deck-disc"></div><div class="tonearm"></div><div class="deck-now"><b></b><small></small></div>${control('toggle','播放','▶','class="radio-toggle"')}</div>
    <div class="record-covers"></div>
    <div class="music-manage">
      ${control('open-search','在线搜免费儿歌','🔍 搜免费儿歌','class="music-tool-btn"')}
      ${control('open-import','自己换歌或导入本地歌曲','📁 导歌 / 贴链接','class="music-tool-btn"')}
    </div>
    <div class="music-drawer" hidden></div>
    <input type="file" class="music-file-input" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac" multiple hidden>
    ${ownSong}<p class="studio-notice" role="status"></p>`

  const toggle=t.body.querySelector<HTMLButtonElement>('.radio-toggle')!
  const disc=t.body.querySelector<HTMLElement>('.deck-disc')!,deck=t.body.querySelector<HTMLElement>('.record-deck')!
  const nowTitle=t.body.querySelector<HTMLElement>('.deck-now b')!,nowSub=t.body.querySelector<HTMLElement>('.deck-now small')!
  const coversEl=t.body.querySelector<HTMLElement>('.record-covers')!
  const drawerEl=t.body.querySelector<HTMLElement>('.music-drawer')!
  const noticeEl=t.body.querySelector<HTMLElement>('.studio-notice')!
  const fileInput=t.body.querySelector<HTMLInputElement>('.music-file-input')!

  const currentTrack=()=>tracks.find(item=>item.id===selectedId)??tracks[0]

  function renderCovers(){
    coversEl.innerHTML=tracks.map(track=>{
      const removeBtn=track.source==='builtin'?'':control('del:'+track.id,'移除'+track.name,'×','class="track-del" title="移除这首歌"')
      return `<div class="record-slot">${control('play:'+track.id,track.name,recordArt(track)+`<span>${esc(track.name)}</span>`,`class="record-btn" aria-pressed="${track.id===selectedId}"`)}${removeBtn}</div>`
    }).join('')
  }

  function renderDrawer(){
    t.body.querySelectorAll('.music-tool-btn').forEach(btn=>{
      const key=btn.getAttribute('data-studio')
      btn.setAttribute('aria-pressed',String((key==='open-search'&&drawer==='search')||(key==='open-import'&&drawer==='import')))
    })
    if(drawer==='none'){drawerEl.hidden=true;drawerEl.innerHTML='';delete drawerEl.dataset.mode;return}
    drawerEl.hidden=false
    // Keep the form (and whatever the parent typed) across result updates.
    if(drawerEl.dataset.mode!==drawer){
      drawerEl.dataset.mode=drawer
    if(drawer==='search'){
      const chips=quickQueries.map(q=>control('q:'+q,'搜'+q,q,'class="music-chip"')).join('')
      drawerEl.innerHTML=`<form class="music-search-form">
          <input type="search" class="music-search-input" placeholder="搜儿歌、摇篮曲、钢琴曲…" aria-label="搜索免费音乐" maxlength="40" autocomplete="off" enterkeyhint="search">
          <button type="submit" class="music-go-btn">搜索</button>
        </form>
        <div class="music-chips">${chips}</div>
        <p class="music-tip"></p>
        <div class="search-song-list"></div>`
      const form=drawerEl.querySelector<HTMLFormElement>('.music-search-form')!
      const input=drawerEl.querySelector<HTMLInputElement>('.music-search-input')!
      let composing=false
      input.addEventListener('compositionstart',()=>{composing=true})
      input.addEventListener('compositionend',()=>{composing=false})
      // Enter that only confirms an IME candidate must not start a search.
      input.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&(ev.isComposing||composing))ev.preventDefault()})
      form.addEventListener('submit',ev=>{
        ev.preventDefault()
        if(composing)return
        void runSearch(input.value)
      })
    }else{
      drawerEl.innerHTML=`<div class="import-box">
          ${control('pick-files','导入本机 MP3 或 M4A 歌曲','📂 从电脑/手机导入完整歌曲（MP3 / M4A / WAV）','class="import-file-btn"')}
          <form class="music-url-form">
            <input type="text" class="url-name" placeholder="给歌曲起个名字（如：小星星）" aria-label="歌曲名称" maxlength="24">
            <input type="url" class="url-link" placeholder="粘贴 MP3 / M4A 音频直链网址" aria-label="音频网址" required>
            <button type="submit" class="music-go-btn">加入唱片架</button>
          </form>
          <p class="music-tip">本机导入的歌曲保存在浏览器里，离线也能完整播放，可随时点击封面右上角 × 更换。</p>
        </div>`
      const form=drawerEl.querySelector<HTMLFormElement>('.music-url-form')!
      form.addEventListener('submit',ev=>{
        ev.preventDefault()
        const nameInput=form.querySelector<HTMLInputElement>('.url-name')!
        const linkInput=form.querySelector<HTMLInputElement>('.url-link')!
        try{
          const added=addUrlTrack(nameInput.value,linkInput.value)
          tracks=listTracks();selectedId=added.id
          renderCovers();update()
          noticeEl.textContent=`已加入「${added.name}」，点击播放吧！`
          nameInput.value='';linkInput.value=''
        }catch(error){
          noticeEl.textContent=error instanceof Error?error.message:'请输入有效的音频网址'
        }
      })
    }
    return
    }
    if(drawer==='search'){
      const go=drawerEl.querySelector<HTMLButtonElement>('.music-go-btn')
      if(go)go.textContent=searching?'搜索中…':'搜索'
      const tip=drawerEl.querySelector<HTMLElement>('.music-tip')
      if(tip)tip.textContent=searchStatus||'免费在线曲库支持试听并一键收入唱片架；想整首离线播放可点「导歌 / 贴链接」。'
      const list=drawerEl.querySelector<HTMLElement>('.search-song-list')
      if(list)list.innerHTML=searchResults.map((song,idx)=>{
        const saved=tracks.some(item=>item.url===song.url)
        return `<div class="search-song">
    ${song.cover?`<img alt="" loading="lazy" decoding="async" src="${esc(song.cover)}">`:'<i aria-hidden="true">'+shopArt('musicNote')+'</i>'}
          <div class="song-meta"><b>${esc(song.name)}</b><small>${esc(song.artist)}</small></div>
          <div class="song-ops">
            ${control('preview:'+idx,'试听'+song.name,'▶','class="song-op"')}
            ${control('add:'+idx,saved?'已在唱片架':'加入唱片架',saved?'✓':'＋','class="song-op add"'+(saved?' disabled':''))}
          </div>
        </div>`
      }).join('')
    }
  }

  async function runSearch(keyword:string){
    const term=keyword.trim()
    if(!term)return
    searchController?.abort()
    searchController=new AbortController()
    searching=true;searchStatus=`正在搜索「${term}」…`;renderDrawer()
    try{
      searchResults=await searchFreeSongs(term,searchController.signal)
      if(t.signal.aborted)return
      searchStatus=searchResults.length?`找到 ${searchResults.length} 首「${term}」，点 ▶ 试听或 ＋ 收入唱片架`:`没有找到「${term}」，换个关键词试试`
    }catch(error){
      if(t.signal.aborted||(error instanceof DOMException&&error.name==='AbortError'))return
      searchResults=[]
      searchStatus=error instanceof Error?error.message:'暂时连不上在线音乐库，可以先导入本地歌曲'
    }finally{
      if(!t.signal.aborted){searching=false;renderDrawer()}
    }
  }

  async function playTrack(track:Track){
    if(!t.sound())t.enableSound()
    stopVoice();stopSong()
    selectedId=track.id
    renderCovers();update()
    const url=await resolveTrackUrl(track)
    if(t.signal.aborted)return
    if(!url){noticeEl.textContent='这首歌的本地文件已失效，可以重新导入';return}
    noticeEl.textContent=''
    const ok=await radio.playSource(track.id,url)
    if(!t.signal.aborted){
      noticeEl.textContent=ok?'':'这首歌暂时无法播放，请换一首或再点一下'
      update()
    }
  }

  function update(){
    const track=currentTrack(),playing=!radio.player.paused&&!radio.player.ended&&radio.currentId()===track.id
    disc.innerHTML=track.cover
      ? `<img class="disc-cover" alt="" src="${esc(track.cover)}">`
      : `<svg aria-hidden="true" viewBox="0 0 56 48">${weather(track.symbol)}</svg>`
    deck.style.setProperty('--label',track.color);deck.classList.toggle('playing',playing)
    nowTitle.textContent=track.name
    nowSub.textContent=track.artist||(track.source==='builtin'?'兔兔内置唱片':track.source==='online'?'在线曲库':'自选歌曲')
    toggle.setAttribute('aria-label',playing?'暂停':t.sound()?'播放':'开启声音并播放')
    toggle.innerHTML=playing?'Ⅱ':t.sound()?'▶':icon('mute',24)
    coversEl.querySelectorAll('.record-btn').forEach(el=>el.setAttribute('aria-pressed',String(el.getAttribute('data-studio')==='play:'+selectedId)))
  }

  fileInput.addEventListener('change',async()=>{
    if(!fileInput.files?.length)return
    noticeEl.textContent='正在导入歌曲…'
    try{
      const added=await addLocalFiles(fileInput.files)
      if(t.signal.aborted)return
      if(!added.length){noticeEl.textContent='请选择 MP3、M4A、WAV 或 OGG 音频文件';return}
      tracks=listTracks();selectedId=added[0].id
      renderCovers();update()
      noticeEl.textContent=`已导入 ${added.length} 首歌曲，点击就能听啦！`
      await playTrack(added[0])
    }catch{
      if(!t.signal.aborted)noticeEl.textContent='导入失败，请换一首小一点的音频试试'
    }finally{
      fileInput.value=''
    }
  },{signal:t.signal})

  for(const evt of ['play','pause','ended','emptied'])radio.player.addEventListener(evt,update,{signal:t.signal})
  t.signal.addEventListener('abort',()=>{searchController?.abort();stopSong()},{once:true})

  t.clicks(async (key,button)=>{
    if(key==='melody'){
      if(!t.sound())t.enableSound()
      radio.pause();stopVoice();playSong(melody)
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)button.querySelectorAll('svg').forEach((note,i)=>note.animate([{transform:'translateY(0)'},{transform:'translateY(-5px)'},{transform:'translateY(0)'}],{duration:330,delay:i*430}))
      return
    }
    if(key==='open-search'){drawer=drawer==='search'?'none':'search';renderDrawer();if(drawer==='search'&&!searchResults.length)void runSearch('小星星');return}
    if(key==='open-import'){drawer=drawer==='import'?'none':'import';renderDrawer();return}
    if(key==='pick-files'){fileInput.click();return}
    if(key.startsWith('q:')){void runSearch(key.slice(2));return}
    if(key.startsWith('preview:')){
      const song=searchResults[Number(key.slice(8))]
      if(song){
        if(!t.sound())t.enableSound()
        stopVoice();stopSong()
        const ok=await radio.playSource('preview:'+song.id,song.url)
        if(!t.signal.aborted)noticeEl.textContent=ok?`正在试听：${song.name}`:'这首试听暂时加载失败'
      }
      return
    }
    if(key.startsWith('add:')){
      const song=searchResults[Number(key.slice(4))]
      if(song){
        const added=addOnlineTrack(song)
        tracks=listTracks();selectedId=added.id
        playFoley('snap',t.sound())
        renderCovers();renderDrawer();update()
        noticeEl.textContent=`已将「${added.name}」收入唱片架！`
      }
      return
    }
    if(key.startsWith('del:')){
      const id=key.slice(4)
      if(radio.currentId()===id)radio.stop()
      await removeCustomTrack(id)
      if(t.signal.aborted)return
      tracks=listTracks()
      if(selectedId===id)selectedId=tracks[0].id
      renderCovers();renderDrawer();update()
      noticeEl.textContent='已从唱片架移除'
      return
    }
    stopSong()
    if(key==='toggle'){
      const track=currentTrack()
      if(!radio.player.paused&&radio.currentId()===track.id){radio.pause();return}
      await playTrack(track);return
    }
    if(key.startsWith('play:')){
      const found=tracks.find(item=>item.id===key.slice(5))
      if(found)await playTrack(found)
      return
    }
  })
  renderCovers()
  update()
  if(radio.player.paused)t.voice('listenMusic')
}
