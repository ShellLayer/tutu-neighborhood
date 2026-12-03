import { avatarIcon, icon } from './art'
import { interiors, roomImage } from './indoors'
import { hasOutfit } from './travel-outfit'
import { dailyPortrait } from './portrait'
import { sticker } from './stickers'
import { ids, places, type Place } from './state'
import { activityPreview, postcards, roomPreview, visitCue } from './discovery'

export const desktopBoard=matchMedia('(min-width:1000px) and (min-height:600px)')


export const button=(action:string,inside:string,cls='',extra='')=>'<button type="button" data-action="'+action+'" class="'+cls+'" '+extra+'>'+inside+'</button>'
export function tool(action:string,symbol:string,label:string) {
  const hints:Record<string,string>={return:'guideStreet',bag:'guideBag',diary:'guideDiary'}
  const art=action==='bag'?sticker('bag',28):action==='diary'?sticker('album',28):icon(symbol,21)
  return button(action,art+'<span>'+label+'</span>','kid-tool','aria-label="'+label+'"'+(hints[action]?' data-guide="'+hints[action]+'"':''))
}
export function playHeader(sound:boolean){
  return '<header class="play-header"><div class="play-brand"><img src="'+import.meta.env.BASE_URL+'bunny.svg" alt=""><strong>兔兔漫游记</strong></div><div class="play-tools">'+
    button('sound',icon(sound?'sound':'mute',22),'sound-circle','aria-label="'+(sound?'关闭':'开启')+'声音" aria-pressed="'+sound+'"')+tool('family','lock','家长')+'</div></header>'
}
export function toy(action:string,key:string,label:string,extra='',cls=''){
  return button(action,sticker(key,56)+'<b>'+label+'</b>','toy-button '+cls,extra)
}
export function welcome(sound:boolean){
  return '<div class="kid-page">'+playHeader(sound)+'<div class="welcome-card"><div class="cover-sky" aria-hidden="true"><i></i><i></i><i></i></div><div class="cover-shape"></div><div class="welcome-hero">'+avatarIcon(138)+'</div><h1>兔兔，出发啦！</h1><div class="cover-toys" aria-hidden="true">'+ids.map(id=>sticker(id,42)).join('')+'</div>'+button('start','<span aria-hidden="true">👣</span> 出发'+icon('arrow',24),'start-adventure','aria-label="出发" data-guide="guideStart"')+'</div></div>'
}
function sceneThumbnail(room:Place,index:number,symbol:string,cls:string){
  return '<i class="scene-thumbnail '+cls+'" aria-hidden="true">'+sticker(symbol,56)+
    '<img alt="" src="'+roomImage(room,index,'thumbnail')+'"></i>'
}
function roomTab(room:Place,index:number,selected:number){
  const item=interiors[room][index]
  return button('switch-room',sceneThumbnail(room,index,item.choices[0].key,'room-picture')+'<span>'+item.name+'</span>','room-tab','data-part="'+index+'" data-guide="'+roomPreview(room,index)+'" aria-label="去'+item.name+'" aria-pressed="'+(selected===index)+'"')
}
export function roomChoices(room:Place,part:number){
  return '<div class="room-choices">'+interiors[room].map((_,i)=>roomTab(room,i,part)).join('')+'</div>'
}
export function groupButton(outings:boolean){
  return button('place-group',sticker(outings?'home':'plaza',28)+'<span>'+(outings?'回生活区':'更多地点')+'</span>'+icon(outings?'back':'arrow',18),'group-button','data-guide="'+(outings?'guideNeighborhood':'guideOutings')+'"')
}
export function roomTabs(room:Place,part:number){
  if(desktopBoard.matches)return interiors[room].map((_,index)=>roomTab(room,index,part)).join('')
  const more=interiors[room].length>2?button('rooms','<b aria-hidden="true">▦</b><span>选房间</span>','room-tab room-picker','aria-label="选房间" data-guide="guideRooms"'):''
  return roomTab(room,0,part)+roomTab(room,Math.max(1,part),part)+more
}
export function playShell(sound:boolean,room:Place|null,stage:string,part=0,groupSwitch=''){
  const name=room?places[room].name:'想去哪儿？'
  const roomMenu=room?'<nav class="room-menu" aria-label="选择房间">'+roomTabs(room,part)+'</nav>':''
  return '<div class="kid-page '+(room?'in-room':'on-street')+'">'+playHeader(sound)+'<article class="play-book" data-theme="'+(room||'world')+'"><header class="story-heading">'+
    '<div class="story-title">'+(room?sticker(room,42):icon('compass',32))+'<h1>'+name+'</h1></div><div class="story-nav">'+
    (room?tool('return','back','上街'):'<span class="group-slot">'+groupSwitch+'</span>')+button('hear','<span aria-hidden="true">👂</span>','replay listen-again','aria-label="再听一遍" title="再听一遍"')+'</div></header>'+roomMenu+'<div class="stage-wrap">'+stage+
    '<div id="reward" class="reward" role="status" aria-live="polite"></div></div><div id="side" class="toy-dock" aria-label="'+(room?'可以玩的活动':'想去的地点')+'"></div></article><div class="pocket-tools">'+tool('bag','bag','书包')+tool('diary','journal','贴纸')+'</div><span id="caption" class="visually-hidden" role="status"></span></div>'
}
export function destinationDock(active:Place|null,ride:boolean,door:Place|null,ready:boolean,walking:boolean,list:readonly Place[],outingsCard:boolean){
  const cards=list.map(id=>{
    const attrs='data-place="'+id+'" data-guide="'+visitCue(id)+'" data-pair="place-'+id+'" '+(!ready?'disabled':'')+' aria-label="去'+places[id].name+'"'
    if(!desktopBoard.matches)return toy('go',id,places[id].small,attrs,active===id?'picked':'')
    const preview=postcards[id]
    const activities=preview.activities.map(key=>'<i data-example="'+key+'">'+sticker(key,37)+'</i>').join('')
    return button('go',sceneThumbnail(id,preview.room,id,'postcard-picture')+'<span class="postcard-name">'+sticker(id,28)+'<b>'+places[id].small+'</b></span><span class="postcard-toys" aria-hidden="true">'+activities+'</span>','toy-button place-postcard'+(active===id?' picked':''),attrs)
  })
  if(outingsCard){
    cards.push(button('place-group',sceneThumbnail('plaza',0,'flyKite','postcard-picture')+'<span class="postcard-name">'+icon('arrow',26)+'<b>更多地点</b></span><span class="postcard-toys" aria-hidden="true"><i>'+sticker('hospital',37)+'</i><i>'+sticker('flyKite',37)+'</i></span>','toy-button place-postcard explore-postcard','aria-label="更多地点" data-guide="guideOutings"'))
  }
  return '<div class="toy-row five'+(list.length>5?' outings-row':'')+'">'+cards.join('')+'</div>'+
    ((ride||(!walking&&door))?'<div class="travel-tools">'+(ride?button('ride',sticker('car',36)+'坐车去','travel-button','aria-label="和家人一起坐车去"'):'')+(!walking&&door?button('enter',icon('door',20)+'进门','travel-button','aria-label="进入'+places[door].small+'"'):'')+'</div>':'')
}
export function actionDock(id:Place,part:number,ready:boolean){
  const choices=interiors[id][part].choices
  const restore=id==='home'&&part===1&&hasOutfit()?button('restore-outfit','<img alt="" src="'+dailyPortrait+'">穿回日常装','everyday-button','aria-label="穿回日常装"'):''
  return '<div class="toy-row '+(choices.length===4?'four':'')+'">'+choices.map(choice=>toy('play',choice.key,choice.label,'data-key="'+choice.key+'" data-guide="'+activityPreview(choice.key,id)+'" data-pair="play-'+choice.key+'" '+(!ready?'disabled':'')+' aria-label="'+choice.label+'"')).join('')+'</div>'+restore
}
