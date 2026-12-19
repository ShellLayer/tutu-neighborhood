export type Tile = readonly [picture:string,name:string,art?:string]
export type Pattern = 'find'|'make'|'steps'|'trail'|'echo'
export type PictureGame = {kind:Pattern; label:string; icon:string; pieces:readonly Tile[]; result:string}
function game(kind:Pattern,label:string,icon:string,result:string,...pieces:Tile[]):PictureGame {
  return {kind,label,icon,result,pieces}
}

export const pictureGames = {
  braveSticker:game('make','勇气奖章','🏅','勇气奖章做好了',['💗','爱心'],['☁️','白云'],['🌻','向日葵']),
  togetherBlocks:game('make','一起搭积木','🧱','大家一起搭好啦',['🟦','蓝方块','blueCube'],['🟨','黄色拱门','yellowArch'],['🔺','红屋顶','redRoof']),
  mixPaint:game('make','调颜色','🎨','调出了自己的颜色',['🟠','橙色','orangePaint'],['🟣','紫色','purplePaint'],['🟢','绿色','greenPaint']),
  trackMedal:game('make','做奖牌','🏅','奖牌做好啦',['🎀','彩带'],['⭐','星星'],['💗','爱心']),
  pineFind:game('find','找森林宝贝','🌰','找到了森林的宝贝',['🌰','橡果'],['🌲','松果'],['🍁','枫叶']),
  forestSong:game('echo','听鸟声','🐦','唱完一支森林小曲',['🐦','蓝鸟'],['🕊️','白鸽'],['🐦‍⬛','灰鸽']),
  woodPrint:game('make','树叶贴画','🍁','拼好了森林画',['🍁','枫叶'],['🌲','松果'],['🐦','小鸟']),
  butterflies:game('find','找蝴蝶','🦋','找到了花园的朋友',['🦋','蝴蝶'],['🐝','蜜蜂'],['🐞','瓢虫']),
  pondArt:game('make','画小池塘','🪷','池塘里开满了花',['🪷','荷花'],['🐸','青蛙'],['🐟','小鱼']),
  reefFind:game('find','找海星','⭐','和海洋朋友碰面啦',['🐠','小丑鱼'],['🐢','海龟'],['🌟','海星']),
  jellySong:game('echo','水母灯','🪼','点亮了水母灯',['🪼','粉水母'],['🪼','蓝水母'],['🪼','金水母']),
  reefArt:game('make','海底贴画','🐠','我的海底世界',['🐢','海龟'],['🐠','小丑鱼'],['🪼','水母']),
  pottery:game('make','彩陶花纹','🏺','给陶罐印好了花纹',['🔶','菱形'],['🌀','水纹'],['🌸','小花']),
  bronzeFind:game('find','寻宝贝','⚱️','发现了三件宝贝',['⚱️','铜鼎'],['🏺','陶罐'],['🔔','编钟']),
  orchestra:game('echo','小小指挥','🎻','指挥了一支乐队',['🎹','钢琴'],['🥁','鼓'],['🎻','小提琴']),
  nightSky:game('make','布置舞台','🌙','布置了星月舞台',['🌙','月亮'],['⭐','星星'],['☁️','云朵']),
  artHunt:game('find','画廊寻宝','🖌️','找齐了画具',['🖌️','画笔'],['🎨','调色盘'],['🖼️','画框']),
  paintGarden:game('make','画花园','🌻','画好了小花园',['🌻','向日葵'],['🌷','郁金香'],['🦋','蝴蝶']),
  doveSong:game('echo','鸽子唱歌','🕊️','鸽子一起咕咕叫',['🕊️','白鸽'],['🐦‍⬛','灰鸽'],['🪽','飞鸽']),
  washHands:game('steps','洗小手','🧼','小手洗干净啦',['🧼','搓泡泡'],['🚿','冲清水'],['🧺','擦干手']),
  layQuilt:game('steps','哄小熊午睡','🧸','小熊睡着啦',['🛏️','铺床单'],['🧸','抱小熊'],['🛌','盖被子']),
  findPillow:game('find','找枕头','🌙','找齐三个小枕头',['⭐','星星'],['🌙','月亮'],['☁️','白云']),
  growGreens:game('steps','种青菜','🥬','收了一把青菜',['🌱','种小苗'],['💧','浇浇水'],['🥬','摘青菜']),
  gardenBugs:game('find','找小虫','🐞','认识了菜园的朋友',['🐞','瓢虫'],['🦋','蝴蝶'],['🐌','蜗牛']),
  checkers:game('trail','陪爷爷跳棋','🔴','彩色棋子到家啦',['🔴','红棋','redChecker'],['🟡','黄棋','yellowChecker'],['🔵','蓝棋','blueChecker']),
  oldPhotos:game('find','看老照片','🖼️','在照片里找到了家人的回忆',['🚲','自行车'],['📻','收音机'],['🪁','风筝']),
  waterFlowers:game('steps','给花浇水','🌷','阳台的花儿绽开了',['🪴','找花盆'],['💧','浇点水'],['🌷','看花开']),
  arrangeFlowers:game('make','插一瓶花','💐','插好了一瓶花',['🌷','郁金香'],['🌼','小雏菊'],['🌻','向日葵']),
  findBook:game('find','找绘本','📚','找到了书里的主人公',['🐘','小象'],['🦊','狐狸'],['🐋','鲸鱼']),
  bookmark:game('make','拼书签','🔖','做好了图案书签',['🌙','小月亮'],['🍁','枫叶'],['🌸','花瓣']),
  sortFruit:game('find','分水果','🍊','把水果分好了',['🍎','苹果'],['🍐','梨'],['🍊','橘子']),
  pickBouquet:game('make','扎花束','🌻','花摊上扎起了小花束',['🌹','玫瑰'],['🌻','向日葵'],['🌷','郁金香']),
  ticket:game('steps','帮小熊取号','🎫','陪小熊排好了队',['🎫','取号'],['🪑','坐一坐'],['🔔','听叫号']),
  findClinic:game('find','认科室图标','🏥','给小熊找到了诊室',['👁️','眼睛'],['🦷','牙齿'],['👂','耳朵']),
  heartbeat:game('echo','小熊心跳节拍','🩺','跟着小熊的心跳敲了节奏',['🥁','咚'],['🔔','叮'],['🎵','嗒']),
  height:game('steps','给小熊量身高','📏','记下了小熊的身高',['🧸','站一站'],['📏','贴尺子'],['⭐','贴星星']),
  orderFood:game('make','点一碗烩面','🍜','点好了自己的烩面',['🥬','青菜'],['🍅','番茄'],['🥚','鸡蛋']),
  carryTray:game('find','帮忙送餐','🍽️','把三份餐送对了桌',['🍜','烩面'],['🥟','饺子'],['🥣','小米粥']),
  stretchNoodles:game('steps','跟师傅扯面','👨‍🍳','跟师傅做了一碗烩面',['🟡','揉面团','dough'],['🤲','拉面片'],['🍜','师傅盛面']),
  pinchBuns:game('make','捏花馍','🥯','捏好了小花馍',['🐰','小兔'],['🌸','小花'],['🐟','小鱼']),
  flyKite:game('trail','放风筝','🪁','风筝飞过了草坪',['🌱','草地'],['🌳','树梢'],['☁️','云边']),
  findKite:game('find','找风筝','🦋','认出了天空的风筝',['🦋','蝴蝶'],['🐟','金鱼'],['🐦','燕子']),
  fountain:game('echo','喷泉音乐','⛲','奏响了喷泉的小曲',['💧','小水滴'],['🫧','水泡'],['🌊','浪花']),
  dance:game('trail','踩节拍','👟','跳完了一段广场舞',['🌸','花瓣'],['⭐','星星'],['🌙','月亮']),
  findFlower:game('find','找海棠','🌸','认出了花径里的春天',['🌸','粉花'],['🌼','黄花'],['🍃','绿叶']),
  petalPrint:game('make','拼花瓣画','🎨','拼出了一朵海棠',['🌸','花瓣'],['🍃','叶子'],['🦋','蝴蝶']),
  birdSong:game('echo','听小鸟唱歌','🐦','和林子里的鸟儿合唱',['🐦','蓝鸟'],['🕊️','白鸽'],['🦜','绿鸟']),
  spotNest:game('find','找鸟巢','🪺','在林间找到了鸟巢',['🪺','鸟巢'],['🪶','羽毛'],['🐣','雏鸟']),
  roofShapes:game('find','找厂房形状','🏭','找到了老厂房的图形',['🔺','尖屋顶','redRoof'],['🟫','方砖','brick'],['⚙️','齿轮','gear']),
  brickPattern:game('make','拼红砖墙','🧱','拼好了红砖花墙',['🧱','红砖','brick'],['🪟','花窗'],['🌿','爬山虎']),
  stampPrint:game('make','做拓印','🎨','印下了二砂的花纹',['⚙️','齿轮纹'],['🍁','叶脉纹'],['🌼','花朵纹']),
  gearTrail:game('trail','转彩色齿轮','⚙️','三个齿轮一起转了',['🔴','红齿轮','redGear'],['🟡','黄齿轮','yellowGear'],['🔵','蓝齿轮','blueGear']),
  sandCastle:game('make','堆沙堡','🏰','沙堡建好啦',['🏯','小塔'],['🌉','拱门'],['🚩','小旗']),
  sandShells:game('find','寻沙中宝贝','🐚','找到了沙里的宝贝',['🐚','贝壳'],['🌟','海星'],['🪨','小石头']),
  rainbowSteps:game('trail','跳彩虹石','🌈','跳过了彩虹小路',['🔴','红石头','redStone'],['🟡','黄石头','yellowStone'],['🔵','蓝石头','blueStone']),
  bubbles:game('trail','追泡泡','🫧','碰到了三颗大泡泡',['🫧','左边的泡泡'],['🫧','上面的泡泡'],['🫧','右边的泡泡'])
} as const

export const foodGames = {
  cook:{label:'一起做饭',icon:'🍳'}, serve:{label:'一起开饭',icon:'🍲'},
  breakfast:{label:'做面包早餐',icon:'🍞'}, packLunch:{label:'装野餐便当',icon:'🧺'},
  shareBread:{label:'分面包',icon:'🥖'}, parkLunch:{label:'打开野餐盒',icon:'🍱'}
} as const
export const tourGames={
  sprint:{label:'跑步摘星',icon:'👟'},
  shoot:{label:'投篮',icon:'🏀'},
  football:{label:'踢球',icon:'⚽'},
  cacheNuts:{label:'松鼠藏果',icon:'🐿️'},
  pollinate:{label:'采花蜜',icon:'🐝'},
  lilyHop:{label:'青蛙跳荷叶',icon:'🐸'},
  reefSwim:{label:'海龟探险',icon:'🐢'},
  fossil:{label:'拼化石',icon:'🐚'},
  digFossil:{label:'考古刷刷',icon:'🖌️'},
  concert:{label:'编首曲子',icon:'🎹'},
  puppetShow:{label:'木偶剧场',icon:'🎭'},
  landscape:{label:'拼风景',icon:'🖼️'},
  pigeons:{label:'喂鸽子',icon:'🐦‍⬛'},
  teaParty:{label:'娃娃茶会',icon:'🧸'},
  snackTime:{label:'尝一尝',icon:'🍭'},
  washVeg:{label:'洗菜做饭',icon:'🥬'},
  basketGame:{label:'装菜篮',icon:'🧺'},
  jamToast:{label:'抹果酱',icon:'🍞'},
} as const
export type TourKey=keyof typeof tourGames
export function isTourGame(key:string):key is TourKey{return Object.hasOwn(tourGames,key)}
export const dailyGames={
  goShopping:{label:'推车购物',icon:'🛒'},
  shopList:{label:'照图买东西',icon:'📝'},
  cashier:{label:'小小收银员',icon:'🧾'},
  packing:{label:'帮忙装袋',icon:'🛍️'},
  weighVeg:{label:'赶早市',icon:'⚖️'},
  fruitShop:{label:'买水果',icon:'🍎'},
  toyShop:{label:'挑娃娃',icon:'🎁'},
  toyPairs:{label:'玩具找朋友',icon:'🐼'},
  bedtime:{label:'晚安兔兔',icon:'🌙'},
  napTime:{label:'一起午睡',icon:'🛏️'},
  washFace:{label:'洗脸',icon:'🧼'},
  bubbleBath:{label:'洗泡泡澡',icon:'🛁'},
  duckPond:{label:'小鸭游泳',icon:'🦆'},
  eggKitchen:{label:'和妈妈炒菜',icon:'🍳'},
  passBall:{label:'传皮球',icon:'🏐'},
  hideSeek:{label:'捉迷藏',icon:'🌳'},
  shareToys:{label:'轮流玩玩具',icon:'🧸'},
  brushTeeth:{label:'刷牙',icon:'🪥'}
} as const
export type DailyKey=keyof typeof dailyGames
export function isDailyGame(key:string):key is DailyKey{return Object.hasOwn(dailyGames,key)}
export const outingGames={
  schoolRun:{label:'上幼儿园',icon:'🎒'},
  schoolHello:{label:'入园问好',icon:'👋'},
  schoolPickup:{label:'放学接我',icon:'🏡'},
  dayStory:{label:'分享今天',icon:'💌'},
  checkIn:{label:'去看医生',icon:'📒'},
  doctorVisit:{label:'医生听诊',icon:'🩺'},
  eyeMatch:{label:'看图找一找',icon:'👀'},
  clinicRest:{label:'陪我休息',icon:'🛋️'},
} as const
export type OutingGame=keyof typeof outingGames
export function isOutingGame(key:string):key is OutingGame{return Object.hasOwn(outingGames,key)}
export type TownKey=keyof typeof pictureGames | keyof typeof foodGames | TourKey | DailyKey | OutingGame
export const townGames={...pictureGames,...foodGames,...tourGames,...dailyGames,...outingGames}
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
