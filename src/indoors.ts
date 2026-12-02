import type { Place, Point } from './state'
import type { Cue } from './voice'
import type { HeightReference } from './room-scale'

export type ActivitySpot = {
  key:Cue; label:string; object:Point; point:Point
}
export type Interior = { name:string; reference:HeightReference; choices:ActivitySpot[] }

function spot(key:Cue, label:string, x:number, y:number, floorY=375):ActivitySpot {
  return {key, label, object:[x,y], point:[Math.max(60, Math.min(840,x)), floorY]}
}

export const interiors: Record<Place, [Interior, Interior]> = {
  home: [
    {
      name:'客厅',
      reference:{floorY:325, topY:177, heightCm:82}, // 沙发靠背
      choices:[spot('blocks','搭积木',66,326), spot('read','看漫画',776,249), spot('listenMusic','听音乐',761,145,411), spot('picnic','和小熊野餐',415,315,425)]
    },
    {
      name:'卧室',
      reference:{floorY:338, topY:251, heightCm:45}, // 床垫上表面
      choices:[spot('basket','提篮子',83,221), spot('bear','抱小熊',338,211), spot('wardrobe','家庭衣柜',733,171)]
    }
  ],
  school: [
    {
      name:'教室',
      reference:{floorY:328, topY:198, heightCm:72}, // 绘本架
      choices:[spot('draw','画画',54,267), spot('poetry','背古诗',582,238), spot('classPhoto','拍照片',744,284)]
    },
    {
      name:'活动室',
      reference:{floorY:324, topY:233, heightCm:60}, // 滑梯踏板
      choices:[spot('band','小乐队',98,282), spot('slide','滑滑梯',759,242)]
    }
  ],
  grand: [
    {
      name:'厨房',
      reference:{floorY:333, topY:36, heightCm:154}, // 奶奶略微俯身，脚的位置按案台后方地面估计
      choices:[spot('dumplings','包饺子',240,224), spot('meal','吃面',749,205)]
    },
    {
      name:'餐厅',
      reference:{floorY:384, topY:209, heightCm:75}, // 餐桌前腿与桌面
      choices:[spot('fridge','贴画和照片',447,218), spot('table','摆筷子',734,227)]
    }
  ],
  mall: [
    {
      name:'轮滑馆',
      reference:{floorY:287, topY:242, heightCm:39}, // 换鞋长凳
      choices:[spot('skate','穿轮滑鞋',63,207), spot('skateGame','轮滑摘星',753,246)]
    },
    {
      name:'甜品店',
      reference:{floorY:309, topY:116, heightCm:120}, // 面包展示柜
      choices:[spot('bun','买面包',144,202), spot('sundae','做冰淇淋',684,155), spot('iceBuy','买冰淇淋',824,217,425)]
    }
  ],
  market: [
    {
      name:'生鲜大厅',
      reference:{floorY:312, topY:218, heightCm:56}, // 木制果箱
      choices:[spot('tomato','称番茄',85,223), spot('greens','称青菜',284,219), spot('fruitBasket','挑水果',511,218), spot('fish','看小鱼',806,191)]
    },
    {
      name:'糖果玩具屋',
      reference:{floorY:345, topY:12, heightCm:175}, // 抓娃娃机外框
      choices:[spot('lollipop','买棒棒糖',98,180), spot('clawGame','抓娃娃',806,199)]
    }
  ]
}
export const roomImage = (id:Place, part:number) => import.meta.env.BASE_URL + 'rooms/' + id + '-' + part + '.webp'
export const spotMatches = (spot:ActivitySpot, key:string) =>
  spot.key === key || (spot.key === 'meal' && ['redMeal','greenMeal','plainMeal'].includes(key))

export const cheer:Partial<Record<Cue,string>>={
  picnicDone:'开动啦',photoPacked:'照片装好啦',dressed:'穿好啦',inventoryFull:'书包装满啦',
  bagArt:'画装好啦',lollipop:'棒棒糖买好啦',iceBuy:'冰淇淋买好啦',eatIce:'冰冰甜甜',shareFruit:'一起吃水果',towerDone:'搭好啦',songDone:'兔兔的歌',dumplingDone:'饺子出锅啦',coneDone:'做好啦',fruitDone:'装满啦',
  basket:'提好啦',bear:'抱抱小熊',read:'翻开啦',tomato:'番茄装好啦',greens:'青菜装好啦',fish:'咕噜咕噜',draw:'画好啦',slide:'哧溜！',
  plainMeal:'热乎乎的面',redMeal:'番茄面！',greenMeal:'青菜面！',table:'开饭啦',fridge:'贴好啦',seePic:'画还在呢',needPic:'先去画画',skate:'碰路锥',skated:'会绕桩啦',bun:'面包好香'
}
