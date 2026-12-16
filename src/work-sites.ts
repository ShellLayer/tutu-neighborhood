import {tourURL} from './tour-art'
import type {Place} from './state'

export type WorkSite={id:string;jobId:string;place:Place;name:string;icon:string;art?:string;label:string}
export const WORK_SITES:readonly WorkSite[]=[
  {id:'school',jobId:'books',place:'school',name:'幼儿园绘本角',icon:'📚',art:tourURL('book'),label:'整理绘本'},
  {id:'restaurant',jobId:'dough',place:'restaurant',name:'小饭店面点厨房',icon:'🥐',art:tourURL('bun'),label:'揉面团'},
  {id:'botanic',jobId:'flowers',place:'botanic',name:'植物园小花房',icon:'🌻',art:tourURL('watering'),label:'浇小花'},
  {id:'mall',jobId:'skates',place:'mall',name:'商场轮滑馆',icon:'🛼',art:tourURL('skate'),label:'擦轮滑鞋'},
  {id:'supermarket',jobId:'gifts',place:'supermarket',name:'生活超市包装台',icon:'🎁',art:tourURL('giftBox'),label:'包礼物'},
  {id:'market',jobId:'basket',place:'market',name:'菜市场果蔬摊',icon:'🧺',art:tourURL('hamper'),label:'装菜篮'},
  {id:'hospital',jobId:'tidy',place:'hospital',name:'社区医院安心小屋',icon:'🧸',art:tourURL('teddy'),label:'送玩具'},
  {id:'theater',jobId:'tickets',place:'theater',name:'大剧院售票亭',icon:'🎟️',art:tourURL('ticket'),label:'发票根'},
  {id:'woods',jobId:'acorns',place:'woods',name:'树木园松鼠林',icon:'🌰',art:tourURL('acorn'),label:'收松果'},
  {id:'stadium',jobId:'sports',place:'stadium',name:'奥体中心球类馆',icon:'🏅',art:tourURL('medal'),label:'擦奖牌'},
]

export function workSiteArt(){
  return '<div id="work-sites" class="work-sites" aria-label="可以打工的地方">'+WORK_SITES.map(site=>
    '<button type="button" class="work-site" data-work="'+site.id+'" data-guide="job-'+site.jobId+'" aria-label="去'+site.name+'打工：'+site.label+'" style="--place-x:'+(site.place==='school'?1:0)+'">'+
      '<span class="work-site-picture">'+(site.art?'<img alt="" loading="eager" decoding="async" src="'+site.art+'">':site.icon)+'</span>'+
      '<span class="work-site-coin" aria-hidden="true">🪙</span>'+
    '</button>'
  ).join('')+'</div>'
}
