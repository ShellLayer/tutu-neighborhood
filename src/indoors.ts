import { extras } from './pastimes'
import type { Place, Point } from './state'
import type { Cue } from './voice'

export type Station = { point:Point; actions:string[] }
export const rooms: Record<Place,Station[]> = {
  home:[{point:[177,326],actions:['basket']},{point:[313,326],actions:['bear']},{point:[661,339],actions:['read']}],
  school:[{point:[225,331],actions:['draw']},{point:[683,347],actions:['slide']}],
  grand:[{point:[235,335],actions:['redMeal','greenMeal','plainMeal']},{point:[470,321],actions:['fridge']},{point:[701,340],actions:['table']}],
  mall:[{point:[231,357],actions:['skate']},{point:[697,330],actions:['bun']}],
  market:[{point:[215,329],actions:['tomato']},{point:[335,328],actions:['greens']},{point:[661,334],actions:['fish']}]
}
export type PlayChoice = { key:Cue; label:string; bounds:[number,number,number,number] }
export const playChoices:Record<Place,PlayChoice[]>={
  home:[{key:'basket',label:'提篮子',bounds:[50,160,192,138]},{key:'bear',label:'抱小熊',bounds:[250,180,111,121]},{key:'read',label:'看漫画',bounds:[541,142,254,158]}],
  school:[{key:'draw',label:'画画',bounds:[118,92,205,206]},{key:'slide',label:'滑滑梯',bounds:[531,88,287,210]}],
  grand:[{key:'meal',label:'吃面',bounds:[36,142,314,159]},{key:'fridge',label:'贴画',bounds:[393,104,153,188]},{key:'table',label:'摆筷子',bounds:[574,178,232,124]}],
  mall:[{key:'skate',label:'穿轮滑鞋',bounds:[57,181,220,127]},{key:'bun',label:'买面包',bounds:[555,74,265,229]}],
  market:[{key:'tomato',label:'称番茄',bounds:[62,143,196,150]},{key:'greens',label:'称青菜',bounds:[258,144,183,148]},{key:'fish',label:'看小鱼',bounds:[526,126,268,171]}]
}
for (const id of Object.keys(extras) as Place[]) {
  const {key,label,point,bounds}=extras[id]
  rooms[id].push({point,actions:[key]})
  playChoices[id].unshift({key,label,bounds})
}
type Attraction = PlayChoice & {point:Point; picture:string}
export const attractions:Partial<Record<Place,Attraction[]>>={
  home:[{key:'listenMusic',label:'听音乐',picture:'listenMusic',bounds:[736,309,118,94],point:[791,425]}],
  market:[
    {key:'clawGame',label:'抓娃娃',picture:'clawGame',bounds:[722,312,126,127],point:[781,453]},
    {key:'lollipop',label:'买棒棒糖',picture:'lollipop',bounds:[71,330,120,87],point:[137,437]},
  ],
  mall:[
    {key:'skateGame',label:'轮滑摘星',picture:'skateGame',bounds:[64,339,116,82],point:[128,434]},
    {key:'iceBuy',label:'买冰淇淋',picture:'sundae',bounds:[621,326,137,95],point:[685,440]},
  ],
}
for(const id of ['home','market','mall'] as const){
  const additions=attractions[id]!
  rooms[id].push(...additions.map(({point,key})=>({point,actions:[key]})))
  playChoices[id].unshift(...additions)
}
export const cheer:Partial<Record<Cue,string>>={
  bagArt:'画装好啦',lollipop:'棒棒糖买好啦',iceBuy:'冰淇淋买好啦',eatIce:'冰冰甜甜',shareFruit:'一起吃水果',towerDone:'搭好啦',songDone:'兔兔的歌',dumplingDone:'饺子出锅啦',coneDone:'做好啦',fruitDone:'装满啦',
  basket:'提好啦',bear:'抱抱小熊',read:'翻开啦',tomato:'番茄装好啦',greens:'青菜装好啦',fish:'咕噜咕噜',draw:'画好啦',slide:'哧溜！',
  plainMeal:'热乎乎的面',redMeal:'番茄面！',greenMeal:'青菜面！',table:'开饭啦',fridge:'贴好啦',seePic:'画还在呢',needPic:'先去画画',skate:'碰路锥',skated:'会绕桩啦',bun:'面包好香'
}
