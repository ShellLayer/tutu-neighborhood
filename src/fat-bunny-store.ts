export type ToolId = 'computer' | 'oven' | 'stationery' | 'printer3d' | 'skateRack'
export type StaffId = 'bearChef' | 'catLibrarian' | 'monkeyMaker' | 'dogCoach'
export type ShopId = 'studio' | 'cake' | 'book' | 'toy' | 'skate'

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
}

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
  place: 'school'|'restaurant'|'botanic'|'mall'|'supermarket'|'market'|'hospital'|'theater'|'woods'|'stadium'
  name: string
  icon: string
  desc: string
  color: string
  voice: 'job-books'|'job-dough'|'job-flowers'|'job-skates'|'job-gifts'|'job-basket'|'job-tidy'|'job-tickets'|'job-acorns'|'job-sports'
}

export const TOOLS: readonly ToolDef[] = [
  {
    id: 'computer',
    name: '创作小电脑',
    icon: '💻',
    price: 25,
    shopId: 'studio',
    shopName: '胖兔游戏工作室',
    desc: '制作兔兔小游戏，上架卖游戏挣金币',
    color: '#6ca4c9',
  },
  {
    id: 'oven',
    name: '烤箱和裱花器',
    icon: '🎂',
    price: 30,
    shopId: 'cake',
    shopName: '胖兔来了 蛋糕店',
    desc: '烤蛋糕胚、挤奶油，开一家甜甜的蛋糕店',
    color: '#e58aa1',
  },
  {
    id: 'stationery',
    name: '彩色纸和魔法笔',
    icon: '📖',
    price: 25,
    shopId: 'book',
    shopName: '胖兔来了 书店',
    desc: '写绘本、进好书，开一家温暖的小书店',
    color: '#c9935a',
  },
  {
    id: 'printer3d',
    name: '3D 打印机和颜料',
    icon: '🖨️',
    price: 40,
    shopId: 'toy',
    shopName: '胖兔来了 玩具店',
    desc: '打印立体小玩具并上色，摆进玩具橱窗',
    color: '#917cc2',
  },
  {
    id: 'skateRack',
    name: '轮滑装备架',
    icon: '🛼',
    price: 35,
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
    icon: '🐻',
    price: 30,
    shopId: 'cake',
    shopName: '胖兔来了 蛋糕店',
    bonus: 12,
    requiresTool: 'oven',
    desc: '帮蛋糕店烤蛋糕，每次护眼打工额外分红 +12 🪙',
  },
  {
    id: 'catLibrarian',
    name: '小猫书店长',
    icon: '🐱',
    price: 25,
    shopId: 'book',
    shopName: '胖兔来了 书店',
    bonus: 10,
    requiresTool: 'stationery',
    desc: '帮书店整理绘本，每次护眼打工额外分红 +10 🪙',
  },
  {
    id: 'monkeyMaker',
    name: '小猴打印师',
    icon: '🐵',
    price: 35,
    shopId: 'toy',
    shopName: '胖兔来了 玩具店',
    bonus: 15,
    requiresTool: 'printer3d',
    desc: '帮玩具店打印涂色，每次护眼打工额外分红 +15 🪙',
  },
  {
    id: 'dogCoach',
    name: '小狗轮滑教练',
    icon: '🐶',
    price: 30,
    shopId: 'skate',
    shopName: '胖兔来了 轮滑店',
    bonus: 12,
    requiresTool: 'skateRack',
    desc: '教大家滑轮滑，每次护眼打工额外分红 +12 🪙',
  },
]

export const JOBS: readonly JobDef[] = [
  { id: 'books', place: 'school', name: '整理绘本架', icon: '📚', desc: '把书架理得整整齐齐', color: '#e6b873', voice: 'job-books' },
  { id: 'dough', place: 'restaurant', name: '帮奶奶揉面', icon: '🥐', desc: '揉出软绵绵的面团', color: '#e69d85', voice: 'job-dough' },
  { id: 'flowers', place: 'botanic', name: '给花房浇水', icon: '🌻', desc: '让小花喝饱甜甜水', color: '#8ab886', voice: 'job-flowers' },
  { id: 'skates', place: 'mall', name: '擦亮轮滑鞋', icon: '🛼', desc: '把轮子擦得亮晶晶', color: '#79b2be', voice: 'job-skates' },
  { id: 'gifts', place: 'supermarket', name: '打包小礼盒', icon: '🎁', desc: '系上漂亮的蝴蝶结', color: '#b492c6', voice: 'job-gifts' },
  { id: 'basket', place: 'market', name: '装好小菜篮', icon: '🧺', desc: '把蔬菜水果装得满满的', color: '#b79955', voice: 'job-basket' },
  { id: 'tidy', place: 'hospital', name: '给小病人送玩具', icon: '🧸', desc: '送一个暖暖的小熊抱抱', color: '#79aa9c', voice: 'job-tidy' },
  { id: 'tickets', place: 'theater', name: '分发演出票', icon: '🎟️', desc: '把票根递给来看戏的朋友', color: '#cc8293', voice: 'job-tickets' },
  { id: 'acorns', place: 'woods', name: '帮松鼠收松果', icon: '🌰', desc: '把松果放进小树洞', color: '#a3845a', voice: 'job-acorns' },
  { id: 'sports', place: 'stadium', name: '擦亮小奖牌', icon: '🏅', desc: '把奖牌擦得闪闪发光', color: '#e4ae56', voice: 'job-sports' },
]

export const DURATIONS = [
  { minutes: 1, label: '1 分钟', tag: '小试一下', reward: 14, icon: '🌤️', voice: 'workOne' },
  { minutes: 3, label: '3 分钟', tag: '护眼推荐', reward: 28, icon: '☀️', voice: 'workThree' },
  { minutes: 5, label: '5 分钟', tag: '好好歇眼', reward: 45, icon: '🌈', voice: 'workFive' },
  { minutes: 10, label: '10 分钟', tag: '远眺大休', reward: 80, icon: '🌙', voice: 'workTen' },
] as const

export const STORE_BOOKS = [
  { id: 'b-star', title: '《星星的秘密》', icon: '🌟', color: '#6b70a8', price: 8 },
  { id: 'b-music', title: '《森林音乐会》', icon: '🎻', color: '#6ca37b', price: 8 },
  { id: 'b-train', title: '《彩虹小火车》', icon: '🚂', color: '#d97d65', price: 8 },
  { id: 'b-dino', title: '《恐龙去哪了》', icon: '🦕', color: '#5c9bb0', price: 8 },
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

