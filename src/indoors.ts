import type { Place, Point } from './state'
import type { Cue } from './voice'
import type { HeightReference } from './room-scale'
import { townGames, type TownKey } from './town-games'

export type RoomAction = Cue | TownKey
export type ActivitySpot = {
  key:RoomAction; label:string; object:Point; point:Point
}
export type Interior = { name:string; reference:HeightReference; choices:ActivitySpot[] }

function spot(key:RoomAction, label:string, x:number, y:number, floorY=375):ActivitySpot {
  return {key, label, object:[x,y], point:[Math.max(60, Math.min(840,x)), floorY]}
}

function activity(key:TownKey,x:number,y:number,label:string=townGames[key].label){
  return spot(key,label,x,y)
}
function setting(name:string,reference:HeightReference,...choices:ActivitySpot[]):Interior {
  return {name,reference,choices}
}
const worktop={floorY:380,topY:230,heightCm:85},bench={floorY:336,topY:262,heightCm:44}
const lowShelf={floorY:350,topY:226,heightCm:72}
export const interiors: Record<Place, Interior[]> = {
  home: [
    {
      name:'客厅',
      reference:{floorY:325, topY:177, heightCm:82}, // 沙发靠背
      choices:[spot('blocks','搭积木',66,326), spot('read','看漫画',776,249), spot('listenMusic','听音乐',761,145,411), spot('picnic','和小熊野餐',415,315,425),activity('schoolRun',195,173)]
    },
    {
      name:'卧室',
      reference:{floorY:338, topY:251, heightCm:45}, // 床垫上表面
      choices:[spot('basket','提篮子',83,221), spot('bear','抱小熊',338,211), spot('wardrobe','家庭衣柜',733,171),activity('bedtime',485,186)]
    },
    setting('浴室卫生间',worktop,activity('washHands',140,224),activity('brushTeeth',365,190),activity('washFace',564,200),activity('bubbleBath',760,255)),
    setting('厨房',worktop,activity('cook',595,214,'和妈妈做饭'),activity('packLunch',125,245),activity('jamToast',348,176),activity('eggKitchen',758,235)),
    setting('餐厅',bench,activity('serve',495,235,'和爸妈开饭'),activity('breakfast',680,240)),
    setting('泡泡浴室',bench,activity('bubbleBath',298,246),activity('duckPond',679,226)),
    setting('家门口',bench,activity('schoolRun',701,155),activity('dayStory',216,218))
  ],
  school: [
    {
      name:'教室',
      reference:{floorY:328, topY:198, heightCm:72}, // 绘本架
      choices:[spot('draw','画画',54,267), spot('poetry','背古诗',582,238), spot('classPhoto','拍照片',744,284),activity('schoolPickup',285,190)]
    },
    {
      name:'活动室',
      reference:{floorY:324, topY:233, heightCm:60}, // 滑梯踏板
      choices:[spot('band','小乐队',98,282), spot('slide','滑滑梯',759,242),activity('puppetShow',485,231)]
    },
    setting('午睡室',{floorY:330,topY:260,heightCm:36},activity('layQuilt',193,237),activity('findPillow',680,210),activity('napTime',434,202)),
    setting('小菜园',bench,activity('growGreens',540,245),activity('gardenBugs',171,214)),
    setting('小操场',bench,activity('passBall',225,270),activity('hideSeek',702,200)),
    setting('伙伴小屋',bench,activity('togetherBlocks',190,251),activity('shareToys',685,247)),
    setting('幼儿园门口',bench,activity('schoolHello',690,196),activity('schoolPickup',235,231))
  ],
  grand: [
    {
      name:'厨房',
      reference:{floorY:333, topY:36, heightCm:154}, // 奶奶略微俯身，脚的位置按案台后方地面估计
      choices:[spot('dumplings','包饺子',240,224), spot('meal','吃面',749,205),activity('cook',490,231,'和奶奶做饭')]
    },
    {
      name:'餐厅',
      reference:{floorY:384, topY:209, heightCm:75}, // 餐桌前腿与桌面
      choices:[spot('fridge','贴画和照片',447,218), spot('table','摆筷子',734,227),activity('serve',226,235,'陪爷爷奶奶开饭')]
    },
    setting('起居室',bench,activity('checkers',458,256),activity('oldPhotos',644,170),activity('teaParty',775,272),activity('shareBread',209,251)),
    setting('阳台花房',lowShelf,activity('waterFlowers',174,248),activity('arrangeFlowers',663,224))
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
    },
    setting('童书店',lowShelf,activity('findBook',175,226),activity('landscape',406,171),activity('bookmark',689,220)),
    setting('玩具店',lowShelf,activity('toyShop',213,186),activity('toyPairs',721,249))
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
    },
    setting('花果摊',worktop,activity('sortFruit',157,242),activity('pickBouquet',697,190),activity('basketGame',417,185)),
    setting('早市菜摊',worktop,activity('weighVeg',390,195),activity('fruitShop',119,234))
  ],
  supermarket:[
    setting('超市货架',lowShelf,activity('goShopping',169,235),activity('shopList',760,221)),
    setting('收银台',worktop,activity('cashier',232,165),activity('packing',682,258))],
  stadium:[
    setting('田径场',bench,activity('sprint',205,206),activity('trackMedal',692,229)),
    setting('球类馆',bench,activity('shoot',205,210),activity('football',695,221))],
  woods:[
    setting('杉树林',bench,activity('cacheNuts',205,206),activity('pineFind',692,229)),
    setting('观鸟台',bench,activity('forestSong',205,210),activity('woodPrint',695,221))],
  botanic:[
    setting('花海小径',bench,activity('pollinate',205,206),activity('butterflies',692,229)),
    setting('热带温室',bench,activity('lilyHop',205,210),activity('pondArt',695,221))],
  ocean:[
    setting('海底隧道',bench,activity('reefSwim',205,206),activity('reefFind',692,229)),
    setting('水母宫',bench,activity('jellySong',205,210),activity('reefArt',695,221))],
  museum:[
    setting('化石探秘展',bench,activity('fossil',205,206),activity('digFossil',692,229)),
    setting('陶器与青铜',bench,activity('pottery',205,210),activity('bronzeFind',695,221))],
  theater:[
    setting('音乐厅',bench,activity('orchestra',205,206),activity('concert',692,229)),
    setting('星月舞台',bench,activity('puppetShow',205,210),activity('nightSky',695,221))],
  gallery:[
    setting('风景展厅',bench,activity('landscape',205,206),activity('artHunt',692,229)),
    setting('创作画室',bench,activity('mixPaint',205,210),activity('paintGarden',695,221))],
  hospital:[
    setting('候诊厅',bench,activity('checkIn',360,181),activity('ticket',168,220),activity('findClinic',705,192)),
    setting('儿童诊室',worktop,activity('heartbeat',594,210),activity('height',193,162),activity('teaParty',411,260,'安慰小熊'),activity('doctorVisit',342,140)),
    setting('儿科门诊',bench,activity('doctorVisit',251,228),activity('eyeMatch',685,157)),
    setting('安心小屋',bench,activity('clinicRest',560,271),activity('braveSticker',201,186))],
  restaurant:[
    setting('点餐大厅',bench,activity('orderFood',243,236),activity('carryTray',696,231),activity('washVeg',428,189)),
    setting('面点厨房',worktop,activity('stretchNoodles',373,215),activity('pinchBuns',704,243))],
  plaza:[
    setting('风筝草坪',bench,activity('flyKite',206,158),activity('findKite',697,135),activity('pigeons',787,302),activity('parkLunch',480,300)),
    setting('音乐广场',bench,activity('fountain',411,194),activity('dance',706,299)),
    setting('鸽子广场',bench,activity('pigeons',293,276),activity('doveSong',674,204))],
  bisha:[
    setting('海棠花径',bench,activity('findFlower',194,180),activity('petalPrint',636,230),activity('parkLunch',460,305)),
    setting('听鸟林',bench,activity('birdSong',198,139),activity('spotNest',690,166),activity('woodPrint',412,265))],
  ersha:[
    setting('红砖厂房',worktop,activity('roofShapes',233,150),activity('brickPattern',640,231)),
    setting('手作工坊',worktop,activity('stampPrint',201,237),activity('gearTrail',646,205),activity('mixPaint',440,258))],
  kidspark:[
    setting('沙池乐园',bench,activity('sandCastle',224,270),activity('sandShells',690,285),activity('digFossil',449,219)),
    setting('彩虹游戏场',bench,activity('rainbowSteps',203,249),activity('bubbles',658,174),activity('parkLunch',485,302))]
}
export const roomImage = (id:Place, part:number, size:'full'|'thumbnail'='full') =>
  import.meta.env.BASE_URL + (size==='thumbnail'?'rooms/previews/':'rooms/') + id + '-' + part + '.webp'
export const spotMatches = (spot:ActivitySpot, key:string) =>
  spot.key === key || (spot.key === 'meal' && ['redMeal','greenMeal','plainMeal'].includes(key))

export const cheer:Partial<Record<Cue,string>>={
  picnicDone:'开动啦',photoPacked:'照片装好啦',dressed:'穿好啦',inventoryFull:'书包装满啦',
  bagArt:'画装好啦',lollipop:'棒棒糖买好啦',iceBuy:'冰淇淋买好啦',eatIce:'冰冰甜甜',shareFruit:'一起吃水果',towerDone:'搭好啦',songDone:'兔兔的歌',dumplingDone:'饺子出锅啦',coneDone:'做好啦',fruitDone:'装满啦',
  basket:'提好啦',bear:'抱抱小熊',read:'翻开啦',tomato:'番茄装好啦',greens:'青菜装好啦',fish:'咕噜咕噜',draw:'画好啦',slide:'哧溜！',
  plainMeal:'热乎乎的面',redMeal:'番茄面！',greenMeal:'青菜面！',table:'开饭啦',fridge:'贴好啦',seePic:'画还在呢',needPic:'先去画画',skate:'碰路锥',skated:'会绕桩啦',bun:'面包好香'
}
