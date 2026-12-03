export type Tile = readonly [picture:string,name:string]
export type Pattern = 'find'|'make'|'steps'|'trail'|'echo'
export type PictureGame = {kind:Pattern; label:string; icon:string; pieces:readonly Tile[]; result:string}
function game(kind:Pattern,label:string,icon:string,result:string,...pieces:Tile[]):PictureGame {
  return {kind,label,icon,result,pieces}
}

export const pictureGames = {
  washHands:game('steps','洗小手','🧼','小手洗干净啦',['🧼','搓泡泡'],['🚿','冲清水'],['🧺','擦干手']),
  brushTeeth:game('steps','刷牙','🪥','牙齿亮晶晶',['🪥','挤牙膏'],['🦷','刷一刷'],['🥤','漱口']),
  layQuilt:game('steps','哄小熊午睡','🧸','小熊睡着啦',['🛏️','铺床单'],['🧸','抱小熊'],['🛌','盖被子']),
  findPillow:game('find','找枕头','🌙','找齐三个小枕头',['⭐','星星'],['🌙','月亮'],['☁️','白云']),
  growGreens:game('steps','种青菜','🥬','收了一把青菜',['🌱','种小苗'],['💧','浇浇水'],['🥬','摘青菜']),
  gardenBugs:game('find','找小虫','🐞','认识了菜园的朋友',['🐞','瓢虫'],['🦋','蝴蝶'],['🐌','蜗牛']),
  checkers:game('trail','陪爷爷跳棋','🔴','彩色棋子到家啦',['🔴','红棋'],['🟡','黄棋'],['🔵','蓝棋']),
  oldPhotos:game('find','看老照片','🖼️','在照片里找到了家人的回忆',['🚲','自行车'],['📻','收音机'],['🪁','风筝']),
  waterFlowers:game('steps','给花浇水','🌷','阳台的花儿绽开了',['🪴','找花盆'],['💧','浇点水'],['🌷','看花开']),
  arrangeFlowers:game('make','插一瓶花','💐','插好了一瓶花',['🌷','郁金香'],['🌼','小雏菊'],['🌻','向日葵']),
  findBook:game('find','找绘本','📚','找到了书里的主人公',['🐘','小象'],['🦊','狐狸'],['🐋','鲸鱼']),
  bookmark:game('make','拼书签','🔖','做好了图案书签',['🌙','小月亮'],['🍁','枫叶'],['🌸','花瓣']),
  sortFruit:game('find','分水果','🍊','把水果分好了',['🍎','苹果'],['🍐','梨'],['🍊','橘子']),
  pickBouquet:game('make','扎花束','🌻','花摊上扎起了小花束',['🌹','玫瑰'],['🌻','向日葵'],['🌷','郁金香']),
  ticket:game('steps','帮小熊取号','🎫','陪小熊排好了队',['🎫','取号'],['🪑','坐一坐'],['🔔','听叫号']),
  findClinic:game('find','认科室图标','🏥','给小熊找到了诊室',['👁️','眼睛'],['🦷','牙齿'],['👂','耳朵']),
  heartbeat:game('echo','听小熊心跳','🩺','跟着小熊的心跳敲了节奏',['🥁','咚'],['🔔','叮'],['🎵','嗒']),
  height:game('steps','给小熊量身高','📏','记下了小熊的身高',['🧸','站一站'],['📏','贴尺子'],['⭐','贴星星']),
  orderFood:game('make','点一碗烩面','🍜','点好了自己的烩面',['🥬','青菜'],['🍅','番茄'],['🥚','鸡蛋']),
  carryTray:game('find','帮忙送餐','🍽️','把三份餐送对了桌',['🍜','烩面'],['🥟','饺子'],['🥣','小米粥']),
  stretchNoodles:game('steps','跟师傅扯面','👨‍🍳','跟师傅做了一碗烩面',['🟡','揉面团'],['🤲','拉面片'],['🍜','师傅盛面']),
  pinchBuns:game('make','捏花馍','🥯','捏好了小花馍',['🐰','小兔'],['🌸','小花'],['🐟','小鱼']),
  flyKite:game('trail','放风筝','🪁','风筝飞过了草坪',['🌱','草地'],['🌳','树梢'],['☁️','云边']),
  findKite:game('find','找风筝','🦋','认出了天空的风筝',['🦋','蝴蝶'],['🐟','金鱼'],['🐦','燕子']),
  fountain:game('echo','喷泉音乐','⛲','奏响了喷泉的小曲',['💧','小水滴'],['🫧','水泡'],['🌊','浪花']),
  dance:game('trail','踩节拍','👟','跳完了一段广场舞',['🌸','花瓣'],['⭐','星星'],['🌙','月亮']),
  findFlower:game('find','找海棠','🌸','认出了花径里的春天',['🌸','粉花'],['🌼','黄花'],['🍃','绿叶']),
  petalPrint:game('make','拼花瓣画','🎨','拼出了一朵海棠',['🌸','花瓣'],['🍃','叶子'],['🦋','蝴蝶']),
  birdSong:game('echo','听小鸟唱歌','🐦','和林子里的鸟儿合唱',['🐦','蓝鸟'],['🕊️','白鸽'],['🦜','绿鸟']),
  spotNest:game('find','找鸟巢','🪺','在林间找到了鸟巢',['🪺','鸟巢'],['🪶','羽毛'],['🐣','雏鸟']),
  roofShapes:game('find','找厂房形状','🏭','找到了老厂房的图形',['🔺','尖屋顶'],['🟫','方砖'],['⚙️','齿轮']),
  brickPattern:game('make','拼红砖墙','🧱','拼好了红砖花墙',['🧱','红砖'],['🪟','花窗'],['🌿','爬山虎']),
  stampPrint:game('make','做拓印','🎨','印下了二砂的花纹',['⚙️','齿轮纹'],['🍁','叶脉纹'],['🌼','花朵纹']),
  gearTrail:game('trail','转彩色齿轮','⚙️','三个齿轮一起转了',['🔴','红齿轮'],['🟡','黄齿轮'],['🔵','蓝齿轮']),
  sandCastle:game('make','堆沙堡','🏰','沙堡建好啦',['🏯','小塔'],['🌉','拱门'],['🚩','小旗']),
  sandShells:game('find','寻沙中宝贝','🐚','找到了沙里的宝贝',['🐚','贝壳'],['⭐','海星'],['🪨','小石头']),
  rainbowSteps:game('trail','跳彩虹石','🌈','跳过了彩虹小路',['🔴','红石头'],['🟡','黄石头'],['🔵','蓝石头']),
  bubbles:game('trail','追泡泡','🫧','碰到了三颗大泡泡',['🫧','左边的泡泡'],['🫧','上面的泡泡'],['🫧','右边的泡泡'])
} as const

export const foodGames = {
  cook:{label:'一起做饭',icon:'🍳'}, serve:{label:'一起开饭',icon:'🍲'},
  breakfast:{label:'做面包早餐',icon:'🍞'}, packLunch:{label:'装野餐便当',icon:'🧺'},
  shareBread:{label:'分面包',icon:'🥖'}, parkLunch:{label:'打开野餐盒',icon:'🍱'}
} as const
export type TownKey=keyof typeof pictureGames | keyof typeof foodGames
export const townGames={...pictureGames,...foodGames}
export const isTownGame=(key:string):key is TownKey=>Object.hasOwn(townGames,key)
export const placeEmoji:Record<string,string>={hospital:'🏥',restaurant:'🍜',plaza:'🪁',bisha:'🌸',ersha:'🏭',kidspark:'🏰',lunchbox:'🍱'}
export type Craft = {id:string;game:keyof typeof pictureGames;picks:number[];slots?:number[]}
export function validCraft(value:unknown):value is Craft {
  const v=value as Craft|undefined
  if(!v||typeof v.id!=='string'||!/^[a-z0-9-]{1,64}$/i.test(v.id)||!Object.hasOwn(pictureGames,v.game))return false
  const game=pictureGames[v.game]
  if(game.kind!=='make'||!Array.isArray(v.picks)||!v.picks.every(i=>Number.isInteger(i)&&i>=0&&i<game.pieces.length))return false
  if(v.slots===undefined)return v.picks.length===3
  return Array.isArray(v.slots)&&v.slots.length===v.picks.length&&v.slots.length>0&&v.slots.length<=6&&
    new Set(v.slots).size===v.slots.length&&v.slots.every(i=>Number.isInteger(i)&&i>=0&&i<6)
}
