export type ToolId = 'computer' | 'oven' | 'stationery' | 'printer3d' | 'skateRack'
export type StaffId = 'bearChef' | 'catLibrarian' | 'monkeyMaker' | 'dogCoach'
export type ShopId = 'studio' | 'cake' | 'book' | 'toy' | 'skate'
export type RestActivityId = 'distance' | 'water' | 'toilet' | 'walk' | 'stretch'

export type MadeItem = {
  id: string
  title: string
  icon: string
  color: string
  price: number
  when: number
  kind?: 'written' | 'bought'
}

export type ActiveShift = {
  jobId: string
  jobName: string
  jobIcon: string
  startedAt: number
  durationSec: number
  reward: number
  minutes: number
  breakId?: RestActivityId
}

export const REST_ACTIVITIES: readonly {id:RestActivityId;name:string;icon:string;cue:Cue;tips:readonly string[]}[] = [
  {id:'distance',name:'看看远方',icon:'tree',cue:'rest-distance',tips:['看看窗外远处的大树或房子吧。','轻轻眨眨眼，找找远处的新东西。','看完远处，也可以起来慢慢走一走。']},
  {id:'water',name:'喝点水',icon:'waterCup',cue:'rest-water',tips:['去喝几口水，慢慢喝，不着急。','喝完把杯子放好，再伸个懒腰。','也可以和家人一起喝点水。']},
  {id:'toilet',name:'上个厕所',icon:'toilet',cue:'rest-toilet',tips:['需要时去上个厕所，可以请大人陪你。','便后记得冲水，再把小手洗干净。','回来后可以喝口水、看看远处。']},
  {id:'walk',name:'散散步',icon:'walk',cue:'rest-walk',tips:['和家人在屋里或楼下慢慢走一走。','抬头看看周围的树、云朵和房子。','不着急，慢慢走，数一数小脚步。']},
  {id:'stretch',name:'伸伸懒腰',icon:'stretch',cue:'rest-stretch',tips:['伸伸手，动动肩膀，慢慢抬抬腿。','像小树一样向上伸一伸，不蹦蹦跳。','做完可以看看远处，喝几口水。']},
] as const

export type FatBunnyState = {
  coins: number
  totalEarned: number
  restCount: number
  restMinutes: number
  tools: Record<ToolId, boolean>
  staff: Record<StaffId, boolean>
  games: MadeItem[]
  cakes: MadeItem[]
  books: MadeItem[]
  toys: MadeItem[]
  skateServed: number
  activeShift: ActiveShift | null
}

export type ToolDef = {
  id: ToolId
  name: string
  icon: string
  price: number
  shopId: ShopId
  shopName: string
  desc: string
  color: string
}

export type StaffDef = {
  id: StaffId
  name: string
  icon: string
  price: number
  shopId: ShopId
  shopName: string
  bonus: number
  requiresTool: ToolId
  desc: string
}

export type JobDef = {
  id: string
  name: string
  icon: string
  desc: string
  color: string
  voice: 'restJob-train'|'restJob-boat'|'restJob-balloon'|'restJob-windmill'|'restJob-beacon'
}

export const TOOLS: readonly ToolDef[] = [
  {
    id: 'computer',
    name: '创作小电脑',
    icon: 'computer',
    price: 40,
    shopId: 'studio',
    shopName: '胖兔游戏工作室',
    desc: '制作兔兔小游戏，上架卖游戏挣金币',
    color: '#6ca4c9',
  },
  {
    id: 'oven',
    name: '烤箱和裱花器',
    icon: 'cake',
    price: 50,
    shopId: 'cake',
    shopName: '胖兔来了 蛋糕店',
    desc: '烤蛋糕胚、挤奶油，开一家甜甜的蛋糕店',
    color: '#e58aa1',
  },
  {
    id: 'stationery',
    name: '彩色纸和魔法笔',
    icon: 'book',
    price: 40,
    shopId: 'book',
    shopName: '胖兔来了 书店',
    desc: '写绘本、进好书，开一家温暖的小书店',
    color: '#c9935a',
  },
  {
    id: 'printer3d',
    name: '3D 打印机和颜料',
    icon: 'printer3d',
    price: 70,
    shopId: 'toy',
    shopName: '胖兔来了 玩具店',
    desc: '打印立体小玩具并上色，摆进玩具橱窗',
    color: '#917cc2',
  },
  {
    id: 'skateRack',
    name: '轮滑装备架',
    icon: 'skate',
    price: 60,
    shopId: 'skate',
    shopName: '胖兔来了 轮滑店',
    desc: '给小伙伴挑轮滑鞋和护具，开酷酷轮滑店',
    color: '#5ba89d',
  },
]

export const STAFF: readonly StaffDef[] = [
  {
    id: 'bearChef',
    name: '小熊甜点师',
    icon: 'bear',
    price: 30,
    shopId: 'cake',
    shopName: '胖兔来了 蛋糕店',
    bonus: 2,
    requiresTool: 'oven',
    desc: '帮蛋糕店烤蛋糕，每次休息打工额外分红 +2 🪙',
  },
  {
    id: 'catLibrarian',
    name: '小猫书店长',
    icon: 'cat',
    price: 25,
    shopId: 'book',
    shopName: '胖兔来了 书店',
    bonus: 2,
    requiresTool: 'stationery',
    desc: '帮书店整理绘本，每次休息打工额外分红 +2 🪙',
  },
  {
    id: 'monkeyMaker',
    name: '小猴打印师',
    icon: 'monkey',
    price: 35,
    shopId: 'toy',
    shopName: '胖兔来了 玩具店',
    bonus: 3,
    requiresTool: 'printer3d',
    desc: '帮玩具店打印涂色，每次休息打工额外分红 +3 🪙',
  },
  {
    id: 'dogCoach',
    name: '小狗轮滑教练',
    icon: 'dog',
    price: 30,
    shopId: 'skate',
    shopName: '胖兔来了 轮滑店',
    bonus: 2,
    requiresTool: 'skateRack',
    desc: '教大家滑轮滑，每次休息打工额外分红 +2 🪙',
  },
]

export const JOBS: readonly JobDef[] = [
  { id: 'train', name: '小火车送包裹', icon: 'train', desc: '坐绿皮火车远行送货，等它开回来', color: '#6ba37d', voice: 'restJob-train' },
  { id: 'boat', name: '小帆船河边送信', icon: 'boat', desc: '顺着小河慢慢漂呀漂，去河对面送信', color: '#5fa4ba', voice: 'restJob-boat' },
  { id: 'balloon', name: '热气球看云朵', icon: 'balloon', desc: '飞到蓝天白云边报天气，抬头看看窗外', color: '#e28b6b', voice: 'restJob-balloon' },
  { id: 'windmill', name: '风车草坪晒果干', icon: 'wheat', desc: '风车慢慢转，等阳光把果干晒香香', color: '#cfa052', voice: 'restJob-windmill' },
  { id: 'beacon', name: '小镇晚安广播亭', icon: 'radio', desc: '给小动物播温柔音乐，闭眼歇一会儿', color: '#8f7eb8', voice: 'restJob-beacon' },
]

export const DURATIONS = [
  { minutes: 1, label: '1 分钟', tag: '小试一下', reward: 6, icon: 'sunCloud', voice: 'workOne' },
  { minutes: 3, label: '3 分钟', tag: '护眼推荐', reward: 16, icon: 'sun', voice: 'workThree' },
  { minutes: 5, label: '5 分钟', tag: '好好歇眼', reward: 26, icon: 'rainbow', voice: 'workFive' },
  { minutes: 10, label: '10 分钟', tag: '远眺大休', reward: 50, icon: 'moon', voice: 'workTen' },
] as const

export const STORE_BOOKS = [
  { id: 'b-star', title: '《星星的秘密》', icon: 'star', color: '#6b70a8', price: 8 },
  { id: 'b-music', title: '《森林音乐会》', icon: 'violin', color: '#6ca37b', price: 8 },
  { id: 'b-train', title: '《彩虹小火车》', icon: 'train', color: '#d97d65', price: 8 },
  { id: 'b-dino', title: '《恐龙去哪了》', icon: 'dino', color: '#5c9bb0', price: 8 },
] as const

const STORAGE_KEY = 'tutu-neighborhood.fat-bunny.v1'

export function defaultFatBunnyState(): FatBunnyState {
  return {
    coins: 15,
    totalEarned: 15,
    restCount: 0,
    restMinutes: 0,
    tools: {
      computer: false,
      oven: false,
      stationery: false,
      printer3d: false,
      skateRack: false,
    },
    staff: {
      bearChef: false,
      catLibrarian: false,
      monkeyMaker: false,
      dogCoach: false,
    },
    games: [],
    cakes: [],
    books: [],
    toys: [],
    skateServed: 0,
    activeShift: null,
  }
}

export function loadFatBunny(): FatBunnyState {
  const base = defaultFatBunnyState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return base
    return normalizeFatBunnyState(JSON.parse(raw), base, new Set(JOBS.map(job => job.id)))
  } catch {
    return base
  }
}

export function saveFatBunny(state: FatBunnyState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {}
}

export function staffDividend(state: FatBunnyState) {
  return STAFF.filter(member => state.staff[member.id]).reduce(
    (acc, member) => ({
      total: acc.total + member.bonus,
      lines: [...acc.lines, { name: member.shopName, staff: member.name, icon: member.icon, bonus: member.bonus }],
    }),
    { total: 0, lines: [] as { name: string; staff: string; icon: string; bonus: number }[] },
  )
}

export function makeId(prefix: string) {
  const rand = crypto.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10)
  return `${prefix}-${rand}`
}
import { normalizeFatBunnyState } from '../shared/fat-bunny.mjs'
import type { Cue } from './voice'

