import { icon, tutuPortrait } from './art'
import { playFoley } from './foley'
import { spawnBurst } from './tactile'
import { mountEyeFreeze } from './eye-freeze'
import type { Cue } from './voice'
import { sticker } from './stickers'
import type { Place } from './state'
import {
  DURATIONS,
  JOBS,
  STAFF,
  STORE_BOOKS,
  TOOLS,
  loadFatBunny,
  makeId,
  saveFatBunny,
  staffDividend,
  type FatBunnyState,
  type ShopId,
  type StaffId,
  type ToolId,
} from './fat-bunny-store'

type TabId = 'work' | 'buy' | 'shops' | 'gallery'

const GAME_HEROES = [['🐰', '小兔'], ['🐻', '小熊'], ['🦕', '恐龙'], ['🐱', '小猫']] as const
const GAME_WORLDS = [['🌲', '森林'], ['🌌', '星空'], ['🏰', '城堡'], ['🌊', '海洋']] as const
const GAME_MODES = [['🏃', '跑酷'], ['💎', '寻宝'], ['⭐', '接星星'], ['🎵', '音乐']] as const

const CAKE_BASES = [['#f7c5c9', '草莓胚'], ['#f8e5b4', '香草胚'], ['#b37c5a', '巧克力胚']] as const
const CAKE_CREAMS = [['#fffaf0', '奶白奶油'], ['#ffd5df', '樱花粉'], ['#c8edd8', '薄荷绿']] as const
const CAKE_TOPS = [['🍓', '大草莓'], ['🕯️', '彩虹蜡烛'], ['🧸', '小熊饼干'], ['⭐', '星星糖']] as const

const BOOK_COLORS = ['#e68c82', '#6ea8c9', '#7bb384', '#a186c4'] as const
const BOOK_HEROES = [['🐰', '兔兔'], ['🐦', '小鸟'], ['🐳', '鲸鱼'], ['🌙', '月亮']] as const
const BOOK_THEMES = ['大冒险', '晚安曲', '交朋友', '魔法屋'] as const

const TOY_MODELS = [['🦕', '小恐龙'], ['🚗', '小汽车'], ['🚀', '小火箭'], ['🐰', '小兔玩偶']] as const
const TOY_PAINTS = [['#e86f60', '活力红'], ['#59a6d4', '天空蓝'], ['#f0be4a', '太阳黄'], ['#9d7ec7', '梦幻紫']] as const

const SKATE_CUSTOMERS = [['🐻', '小熊'], ['🐱', '小猫'], ['🐶', '小狗'], ['🦆', '小鸭']] as const
const SKATE_COLORS = [['#f0879e', '草莓粉'], ['#64b4d8', '晴空蓝'], ['#f2c557', '柠檬黄'], ['#73b886', '青草绿']] as const
const SKATE_GEAR = [['🪖', '彩虹头盔'], ['⭐', '星星护膝']] as const

export function openFatBunnyHub(
  dialog: HTMLDialogElement,
  options: {
    sound: () => boolean
    voice?: (cue: Cue) => void
    parentOverride?: (onVerified: () => void) => void
    travel?: (place: Place) => void
    onStateChange?: (state: FatBunnyState) => void
  },
  initialTab: TabId = 'work',
  initialJob?: string,
) {
  const controller = new AbortController()
  const { signal } = controller
  let state = loadFatBunny()
  let tab: TabId = initialTab
  let activeShop: ShopId | null = null
  let selectedJob = 0
  let selectedDuration = 1
  let step: 'job'|'duration' = initialJob ? 'duration' : 'job'
  let notice = ''
  let printing = false
  let printTimer = 0
  let announced = false

  let gameHero = 0, gameWorld = 0, gameMode = 0
  let cakeBase = 0, cakeCream = 0, cakeTop = 0
  let bookColor = 0, bookHero = 0, bookTheme = 0
  let toyModel = 0, toyPaint = 0
  let skateCustomer = 0, skateColor = 0, skateGear = 0

  dialog.classList.add('fat-bunny-dialog')
  dialog.setAttribute('aria-label', '胖兔来了 · 创业与护眼打工')
  if (initialJob) {
    const index = JOBS.findIndex(job => job.id === initialJob)
    if (index >= 0) selectedJob = index
  }

  const commit = () => {
    saveFatBunny(state)
    options.onStateChange?.(state)
  }

  const toastCenter = (msg: string, burstKind: 'sparkle' | 'heart' = 'sparkle') => {
    notice = msg
    const box = dialog.getBoundingClientRect()
    const host = dialog.querySelector<HTMLElement>('.fb-shell')
    if (host) spawnBurst(host, box.left + box.width / 2, box.top + 110, burstKind)
  }

  function renderWorkTab() {
    const job = JOBS[selectedJob]
    const dur = DURATIONS[selectedDuration]
    const div = staffDividend(state)
    const jobCards = JOBS.map(
      (item, idx) =>
        `<button type="button" class="fb-job-card${idx === selectedJob ? ' picked' : ''}" data-fb="job:${idx}" style="--accent:${item.color}" aria-pressed="${idx === selectedJob}">
          <span class="fb-emoji">${sticker(item.place,54)}<i>${item.icon}</i></span>
          <b>${item.name}</b>
          <small>${item.desc}</small>
          <span class="fb-job-place" aria-hidden="true">📍 在地图上</span>
        </button>`,
    ).join('')
    const durBtns = DURATIONS.map(
      (item, idx) =>
        `<button type="button" class="fb-dur-btn${idx === selectedDuration ? ' picked' : ''}" data-fb="dur:${idx}" aria-pressed="${idx === selectedDuration}">
          <span class="fb-dur-picture" aria-hidden="true">${item.icon}</span>
          <b>${item.label}</b>
          <span>+${item.reward} 🪙</span>
          <small>👂 ${item.tag}</small>
        </button>`,
    ).join('')
    const staffTip = div.total
      ? `<p class="fb-staff-bonus">✨ 已雇佣的小店员也会一起营业，额外分红 <b>+${div.total} 🪙</b>（共可得 <b>+${dur.reward + div.total} 🪙</b>）</p>`
      : `<p class="fb-staff-bonus">💡 赚了金币去买生产工具、开「胖兔来了」店铺并雇小店员，打工时店铺也会一起赚金币！</p>`

    return `<div class="fb-work-panel">
      <div class="fb-work-audio-row"><span class="fb-work-step-picture" aria-hidden="true">${step === 'job' ? '🗺️' : job.icon}</span><button type="button" class="fb-big-ear" data-fb="hear-work" aria-label="再听一遍怎么打工">👂</button></div>
      ${step === 'duration' ? `<div class="fb-job-grid fb-selected-job"><button type="button" class="fb-job-card picked" data-fb="job:${selectedJob}" style="--accent:${job.color}"><span class="fb-emoji">${sticker(job.place,54)}<i>${job.icon}</i></span><b>${job.name}</b><small>👂 点图听一听</small></button></div>` : ''}
      ${step === 'duration' ? '<button type="button" class="fb-visit-job" data-fb="visit-job">'+sticker(job.place,28)+' 去这里</button>' : ''}
      <div class="fb-section-head">
        <h3>${step === 'job' ? '<span aria-hidden="true">🪙</span> 点图片选工作' : '<span aria-hidden="true">🌿</span> 点太阳或月亮，让眼睛休息'}</h3>
        <span>${step === 'job' ? '地图上的金色硬币，也能直接开工。' : '工作时电脑会休息，小眼睛也看看远处。'}</span>
      </div>
      ${step === 'job' ? `<div class="fb-job-grid">${jobCards}</div><div class="fb-map-job-guide" aria-hidden="true"><span>🗺️</span><b>看地图上的小图片</b><i>👆</i><span>🪙</span></div><button type="button" class="fb-start-work" data-action="close"><span>🗺️</span><b>去地图找工作</b></button>` : `<div class="fb-dur-row">${durBtns}</div><button type="button" class="fb-start-work" data-fb="start-shift"><span class="fb-start-job-icon">${job.icon}</span><span>${dur.icon}</span><b>开工</b><span class="fb-start-coins">+${dur.reward + div.total} 🪙</span></button>`}
      ${staffTip}
    </div>`
  }

  function renderBuyTab() {
    const toolCards = TOOLS.map(tool => {
      const owned = state.tools[tool.id]
      const canBuy = !owned && state.coins >= tool.price
      return `<article class="fb-market-card${owned ? ' owned' : ''}" style="--accent:${tool.color}">
        <div class="fb-market-icon">${tool.icon}</div>
        <div class="fb-market-info">
          <h4>${tool.name}</h4>
          <p>${tool.desc}</p>
          <small>解锁：${tool.shopName}</small>
        </div>
        ${
          owned
            ? `<button type="button" class="fb-go-shop-btn" data-fb="open-shop:${tool.shopId}">去营业 ➜</button>`
            : `<button type="button" class="fb-buy-btn" data-fb="buy-tool:${tool.id}" ${canBuy ? '' : 'disabled'}>🪙 ${tool.price} 买下来</button>`
        }
      </article>`
    }).join('')

    const staffCards = STAFF.map(member => {
      const hired = state.staff[member.id]
      const hasShop = state.tools[member.requiresTool]
      const canHire = !hired && hasShop && state.coins >= member.price
      return `<article class="fb-market-card staff-card${hired ? ' owned' : ''}">
        <div class="fb-market-icon">${member.icon}</div>
        <div class="fb-market-info">
          <h4>${member.name}</h4>
          <p>${member.desc}</p>
          <small>所属：${member.shopName}</small>
        </div>
        ${
          hired
            ? `<span class="fb-owned-pill">✓ 已上岗</span>`
            : !hasShop
              ? `<span class="fb-lock-pill">先买对应工具</span>`
              : `<button type="button" class="fb-buy-btn" data-fb="hire:${member.id}" ${canHire ? '' : 'disabled'}>🪙 ${member.price} 雇佣</button>`
        }
      </article>`
    }).join('')

    return `<div class="fb-buy-panel">
      <div class="fb-section-head"><h3>🛠️ 买生产工具（打开店铺与创作）</h3><span>不乱买消耗品，买工具自己创造和开店！</span></div>
      <div class="fb-market-grid">${toolCards}</div>
      <div class="fb-section-head"><h3>🐾 雇佣小动物店员（帮你守店分红）</h3></div>
      <div class="fb-market-grid">${staffCards}</div>
    </div>`
  }

  function renderShopDetail(shopId: ShopId) {
    const backBar = `<div class="fb-shop-bar"><button type="button" class="fb-back-shops" data-fb="close-shop">← 返回商业街</button></div>`

    if (shopId === 'studio') {
      const hero = GAME_HEROES[gameHero], world = GAME_WORLDS[gameWorld], mode = GAME_MODES[gameMode]
      const gameTitle = `${hero[1]}${world[1]}${mode[1]}`
      return `${backBar}<div class="fb-workshop theme-studio">
        <div class="fb-awning">💻 胖兔游戏工作室 · 用小电脑做游戏卖游戏</div>
        <div class="fb-preview-screen">
          <div class="game-box">
            <div class="game-screen"><span>${world[0]}</span><b>${hero[0]}</b><i>${mode[0]}</i></div>
            <strong>《${gameTitle}》</strong>
          </div>
        </div>
        <div class="fb-pick-group">
          <label>选主角</label>
          <div class="fb-chips">${GAME_HEROES.map(([em, n], i) => `<button type="button" data-fb="gh:${i}" aria-pressed="${i === gameHero}">${em} ${n}</button>`).join('')}</div>
        </div>
        <div class="fb-pick-group">
          <label>选场景</label>
          <div class="fb-chips">${GAME_WORLDS.map(([em, n], i) => `<button type="button" data-fb="gw:${i}" aria-pressed="${i === gameWorld}">${em} ${n}</button>`).join('')}</div>
        </div>
        <div class="fb-pick-group">
          <label>选玩法</label>
          <div class="fb-chips">${GAME_MODES.map(([em, n], i) => `<button type="button" data-fb="gm:${i}" aria-pressed="${i === gameMode}">${em} ${n}</button>`).join('')}</div>
        </div>
        <button type="button" class="fb-sell-btn" data-fb="sell-game">🚀 做好啦！上架卖游戏（+18 🪙）</button>
      </div>`
    }

    if (shopId === 'cake') {
      const base = CAKE_BASES[cakeBase], cream = CAKE_CREAMS[cakeCream], top = CAKE_TOPS[cakeTop]
      const bonus = state.staff.bearChef ? 4 : 0
      return `${backBar}<div class="fb-workshop theme-cake">
        <div class="fb-awning">🎂 胖兔来了 蛋糕店${state.staff.bearChef ? ' · 🐻小熊甜点师在岗' : ''}</div>
        <div class="fb-preview-screen">
          <div class="cake-art">
            <div class="cake-top">${top[0]}</div>
            <div class="cake-frosting" style="background:${cream[0]}"></div>
            <div class="cake-layer" style="background:${base[0]}"></div>
            <div class="cake-plate"></div>
          </div>
          <strong>${base[1]} · ${top[1]}蛋糕</strong>
        </div>
        <div class="fb-pick-group">
          <label>蛋糕胚</label>
          <div class="fb-chips">${CAKE_BASES.map(([col, n], i) => `<button type="button" data-fb="cb:${i}" aria-pressed="${i === cakeBase}"><i class="dot" style="background:${col}"></i>${n}</button>`).join('')}</div>
        </div>
        <div class="fb-pick-group">
          <label>奶油</label>
          <div class="fb-chips">${CAKE_CREAMS.map(([col, n], i) => `<button type="button" data-fb="cc:${i}" aria-pressed="${i === cakeCream}"><i class="dot" style="background:${col}"></i>${n}</button>`).join('')}</div>
        </div>
        <div class="fb-pick-group">
          <label>装饰</label>
          <div class="fb-chips">${CAKE_TOPS.map(([em, n], i) => `<button type="button" data-fb="ct:${i}" aria-pressed="${i === cakeTop}">${em} ${n}</button>`).join('')}</div>
        </div>
        <button type="button" class="fb-sell-btn" data-fb="sell-cake">🛎️ 摆上橱窗卖蛋糕（+${16 + bonus} 🪙）</button>
      </div>`
    }

    if (shopId === 'book') {
      const col = BOOK_COLORS[bookColor], hero = BOOK_HEROES[bookHero], theme = BOOK_THEMES[bookTheme]
      const bookTitle = `《${hero[1]}的${theme}》`
      const bonus = state.staff.catLibrarian ? 3 : 0
      const storeCards = STORE_BOOKS.map(b => {
        const owned = state.books.some(x => x.id === b.id)
        return `<button type="button" class="fb-mini-book" data-fb="buy-book:${b.id}" style="--book:${b.color}" ${owned || state.coins < b.price ? 'disabled' : ''}>
          <span>${b.icon}</span><b>${b.title}</b><small>${owned ? '已收藏' : `🪙 ${b.price} 买书`}</small>
        </button>`
      }).join('')
      return `${backBar}<div class="fb-workshop theme-book">
        <div class="fb-awning">📖 胖兔来了 书店${state.staff.catLibrarian ? ' · 🐱小猫书店长在岗' : ''}</div>
        <div class="fb-preview-screen">
          <div class="book-cover-preview" style="background:${col}">
            <span>${hero[0]}</span>
            <b>${bookTitle}</b>
            <small>作者：胖兔</small>
          </div>
        </div>
        <div class="fb-pick-group">
          <label>封皮纸色</label>
          <div class="fb-chips">${BOOK_COLORS.map((c, i) => `<button type="button" data-fb="bc:${i}" aria-pressed="${i === bookColor}"><i class="dot" style="background:${c}"></i>纸色${i + 1}</button>`).join('')}</div>
        </div>
        <div class="fb-pick-group">
          <label>书里主角</label>
          <div class="fb-chips">${BOOK_HEROES.map(([em, n], i) => `<button type="button" data-fb="bh:${i}" aria-pressed="${i === bookHero}">${em} ${n}</button>`).join('')}</div>
        </div>
        <div class="fb-pick-group">
          <label>故事主题</label>
          <div class="fb-chips">${BOOK_THEMES.map((tName, i) => `<button type="button" data-fb="bt:${i}" aria-pressed="${i === bookTheme}">${tName}</button>`).join('')}</div>
        </div>
        <button type="button" class="fb-sell-btn" data-fb="sell-book">✍️ 用纸和笔写书上架（+${15 + bonus} 🪙）</button>
        <div class="fb-sub-shelf">
          <h4>📚 书店淘好书（买书收藏）</h4>
          <div class="fb-mini-books">${storeCards}</div>
        </div>
      </div>`
    }

    if (shopId === 'toy') {
      const model = TOY_MODELS[toyModel], paint = TOY_PAINTS[toyPaint]
      const bonus = state.staff.monkeyMaker ? 5 : 0
      return `${backBar}<div class="fb-workshop theme-toy">
        <div class="fb-awning">🖨️ 胖兔来了 玩具店${state.staff.monkeyMaker ? ' · 🐵小猴打印师在岗' : ''}</div>
        <div class="fb-preview-screen">
          <div class="printer-stage${printing ? ' printing' : ''}" style="--toy-color:${paint[0]}">
            <div class="printer-head"></div>
            <div class="printer-figure">${model[0]}</div>
            <div class="printer-bed"></div>
          </div>
          <strong>${printing ? '3D 打印机滋滋打印上色中…' : `${paint[1]}${model[1]}`}</strong>
        </div>
        <div class="fb-pick-group">
          <label>挑 3D 模型</label>
          <div class="fb-chips">${TOY_MODELS.map(([em, n], i) => `<button type="button" data-fb="tm:${i}" aria-pressed="${i === toyModel}" ${printing ? 'disabled' : ''}>${em} ${n}</button>`).join('')}</div>
        </div>
        <div class="fb-pick-group">
          <label>挑彩虹颜料</label>
          <div class="fb-chips">${TOY_PAINTS.map(([col, n], i) => `<button type="button" data-fb="tp:${i}" aria-pressed="${i === toyPaint}" ${printing ? 'disabled' : ''}><i class="dot" style="background:${col}"></i>${n}</button>`).join('')}</div>
        </div>
        <button type="button" class="fb-sell-btn" data-fb="print-toy" ${printing ? 'disabled' : ''}>
          ${printing ? '🖨️ 正在打印涂色…' : `🖨️ 3D 打印涂色并售卖（+${20 + bonus} 🪙）`}
        </button>
      </div>`
    }

    const guest = SKATE_CUSTOMERS[skateCustomer], col = SKATE_COLORS[skateColor], gear = SKATE_GEAR[skateGear]
    const bonus = state.staff.dogCoach ? 6 : 0
    return `${backBar}<div class="fb-workshop theme-skate">
      <div class="fb-awning">🛼 胖兔来了 轮滑店${state.staff.dogCoach ? ' · 🐶小狗轮滑教练在岗' : ''}</div>
      <div class="fb-preview-screen">
        <div class="skate-rink">
          <span class="rink-guest">${guest[0]}</span>
          <span class="rink-skate" style="background:${col[0]}">🛼 ${gear[0]}</span>
        </div>
        <strong>${guest[1]}穿上${col[1]}轮滑鞋 + ${gear[1]}！</strong>
      </div>
      <div class="fb-pick-group">
        <label>挑轮滑鞋颜色</label>
        <div class="fb-chips">${SKATE_COLORS.map(([c, n], i) => `<button type="button" data-fb="sc:${i}" aria-pressed="${i === skateColor}"><i class="dot" style="background:${c}"></i>${n}</button>`).join('')}</div>
      </div>
      <div class="fb-pick-group">
        <label>戴安全护具</label>
        <div class="fb-chips">${SKATE_GEAR.map(([em, n], i) => `<button type="button" data-fb="sg:${i}" aria-pressed="${i === skateGear}">${em} ${n}</button>`).join('')}</div>
      </div>
      <button type="button" class="fb-sell-btn" data-fb="serve-skate">✨ 去赛道滑起来！（+${16 + bonus} 🪙）</button>
    </div>`
  }

  function renderShopsTab() {
    if (activeShop) return renderShopDetail(activeShop)
    const cards = TOOLS.map(tool => {
      const open = state.tools[tool.id]
      const helper = STAFF.find(s => s.shopId === tool.shopId)
      const hasHelper = helper ? state.staff[helper.id] : false
      const countText =
        tool.shopId === 'studio'
          ? `已做出 ${state.games.length} 款游戏`
          : tool.shopId === 'cake'
            ? `已卖出 ${state.cakes.length} 个蛋糕`
            : tool.shopId === 'book'
              ? `书架藏书 ${state.books.length} 本`
              : tool.shopId === 'toy'
                ? `已打印 ${state.toys.length} 个玩具`
                : `已接待 ${state.skateServed} 位小顾客`
      return `<button type="button" class="fb-shop-front${open ? ' open' : ' locked'}" style="--accent:${tool.color}" data-fb="${open ? 'open-shop:' + tool.shopId : 'goto-buy'}">
        <div class="fb-shop-roof"></div>
        <div class="fb-shop-icon">${tool.icon}</div>
        <b>${tool.shopName}</b>
        <span class="fb-shop-meta">${open ? countText : `需先买「${tool.name}」`}</span>
        ${hasHelper && helper ? `<small class="fb-shop-staff">${helper.icon} ${helper.name}守店中</small>` : ''}
      </button>`
    }).join('')
    return `<div class="fb-shops-panel">
      <div class="fb-section-head"><h3>🏪 胖兔来了 · 创业一条街</h3><span>点开张的店铺，亲手制作作品赚金币！</span></div>
      <div class="fb-shop-grid">${cards}</div>
    </div>`
  }

  function renderGalleryTab() {
    const renderList = (title: string, items: { icon: string; title: string; color: string }[], empty: string) =>
      `<div class="fb-gallery-group">
        <h4>${title} (${items.length})</h4>
        ${
          items.length
            ? `<div class="fb-trophy-row">${items
                .slice(-8)
                .reverse()
                .map(it => `<span class="fb-trophy" style="--accent:${it.color}"><i>${it.icon}</i><b>${it.title}</b></span>`)
                .join('')}</div>`
            : `<p class="fb-empty-tip">${empty}</p>`
        }
      </div>`

    return `<div class="fb-gallery-panel">
      <div class="fb-stats-strip">
        <div><b>${state.restCount}</b><span>护眼打工次数</span></div>
        <div><b>${state.restMinutes} 分钟</b><span>累计歇眼时长</span></div>
        <div><b>${state.totalEarned} 🪙</b><span>累计挣到金币</span></div>
      </div>
      ${renderList('💻 制作并卖出的游戏', state.games, '买到小电脑就可以制作兔兔的第一款游戏啦！')}
      ${renderList('🎂 胖兔来了 蛋糕店作品', state.cakes, '开张蛋糕店后，招牌蛋糕会陈列在这里。')}
      ${renderList('📖 胖兔来了 书店藏书与著作', state.books, '写的新书和买来的好书都会排在书架上。')}
      ${renderList('🖨️ 胖兔来了 玩具店 3D 玩具', state.toys, '用 3D 打印机打出的小玩具会摆在这里。')}
    </div>`
  }

  function render() {
    const openShopCount = TOOLS.filter(t => state.tools[t.id]).length
    const bodyHtml =
      tab === 'work'
        ? renderWorkTab()
        : tab === 'buy'
          ? renderBuyTab()
          : tab === 'shops'
            ? renderShopsTab()
            : renderGalleryTab()

    dialog.innerHTML = `<section class="fb-shell">
      <header class="fb-header">
        <div class="fb-brand">
          <div class="fb-avatar">${tutuPortrait()}</div>
          <div>
            <h2>胖兔来了 · 小小创业屋</h2>
            <small>护眼打工挣金币 · 买工具开店铺</small>
          </div>
        </div>
        <div class="fb-header-right">
          <div class="fb-wallet" aria-label="当前有${state.coins}枚胖兔金币">🪙 <b>${state.coins}</b></div>
          <button type="button" class="fb-close" data-action="close" aria-label="收起来">${icon('close', 24)}</button>
        </div>
      </header>
      <nav class="fb-tabs" role="tablist" aria-label="胖兔来了功能">
        <button type="button" data-fb="tab:work" role="tab" aria-selected="${tab === 'work'}">🌿 护眼打工</button>
        <button type="button" data-fb="tab:buy" role="tab" aria-selected="${tab === 'buy'}">🛠️ 买工具雇人</button>
        <button type="button" data-fb="tab:shops" role="tab" aria-selected="${tab === 'shops'}">🏪 胖兔店铺 (${openShopCount}/5)</button>
        <button type="button" data-fb="tab:gallery" role="tab" aria-selected="${tab === 'gallery'}">🏆 展柜</button>
      </nav>
      ${notice ? `<div class="fb-notice" role="status">${notice}</div>` : ''}
      <div class="fb-content">${bodyHtml}</div>
    </section>`
  }

  dialog.addEventListener(
    'click',
    event => {
      const hit = (event.target as Element).closest<HTMLButtonElement>('[data-fb]')
      if (!hit || hit.disabled) return
      const cmd = hit.dataset.fb!

      if (cmd.startsWith('tab:')) {
        tab = cmd.slice(4) as TabId
        activeShop = null
        step = 'job'
        notice = ''
        playFoley('wood', options.sound())
        render()
        return
      }
      if (cmd === 'goto-buy') {
        tab = 'buy'
        notice = '先用金币买下对应的生产工具，店铺就立刻开张啦！'
        playFoley('wood', options.sound())
        render()
        return
      }
      if (cmd.startsWith('job:')) {
        selectedJob = Number(cmd.slice(4))
        step = 'duration'
        playFoley('wood', options.sound())
        options.voice?.(JOBS[selectedJob].voice)
        render()
        return
      }
      if (cmd.startsWith('dur:')) {
        selectedDuration = Number(cmd.slice(4))
        playFoley('wood', options.sound())
        options.voice?.(DURATIONS[selectedDuration].voice)
        render()
        return
      }
      if (cmd === 'hear-work') {
        options.voice?.(step === 'duration' ? DURATIONS[selectedDuration].voice : 'fatBunnyWork')
        return
      }
      if (cmd === 'visit-job') {
        options.travel?.(JOBS[selectedJob].place)
        return
      }
      if (cmd === 'start-shift') {
        const job = JOBS[selectedJob]
        const dur = DURATIONS[selectedDuration]
        const shift = {
          jobId: job.id,
          jobName: job.name,
          jobIcon: job.icon,
          startedAt: Date.now(),
          durationSec: dur.minutes * 60,
          reward: dur.reward,
          minutes: dur.minutes,
        }
        state.activeShift = shift
        commit()
        playFoley('snap', options.sound())
        controller.abort()
        dialog.classList.remove('fat-bunny-dialog')
        dialog.close()
        mountEyeFreeze(shift, options.sound, (nextState, paid) => {
          options.onStateChange?.(nextState)
          if (paid) openFatBunnyHub(dialog, options, 'buy')
        }, options.voice, options.parentOverride)
        return
      }
      if (cmd.startsWith('buy-tool:')) {
        const id = cmd.slice(9) as ToolId
        const tool = TOOLS.find(item => item.id === id)
        if (!tool || state.tools[id] || state.coins < tool.price) return
        state.coins -= tool.price
        state.tools[id] = true
        commit()
        playFoley('sparkle', options.sound())
        tab = 'shops'
        activeShop = tool.shopId
        render()
        toastCenter(`🎉 买下「${tool.name}」啦！「${tool.shopName}」正式开业！`)
        render()
        return
      }
      if (cmd.startsWith('hire:')) {
        const id = cmd.slice(5) as StaffId
        const member = STAFF.find(item => item.id === id)
        if (!member || state.staff[id] || !state.tools[member.requiresTool] || state.coins < member.price) return
        state.coins -= member.price
        state.staff[id] = true
        commit()
        playFoley('sparkle', options.sound())
        render()
        toastCenter(`🐾 欢迎 ${member.icon} ${member.name} 加入「${member.shopName}」！`)
        render()
        return
      }
      if (cmd.startsWith('open-shop:')) {
        tab = 'shops'
        activeShop = cmd.slice(10) as ShopId
        notice = ''
        playFoley('wood', options.sound())
        render()
        return
      }
      if (cmd === 'close-shop') {
        activeShop = null
        notice = ''
        render()
        return
      }

      if (cmd.startsWith('gh:')) { gameHero = Number(cmd.slice(3)); playFoley('wood', options.sound()); render(); return }
      if (cmd.startsWith('gw:')) { gameWorld = Number(cmd.slice(3)); playFoley('wood', options.sound()); render(); return }
      if (cmd.startsWith('gm:')) { gameMode = Number(cmd.slice(3)); playFoley('wood', options.sound()); render(); return }
      if (cmd.startsWith('cb:')) { cakeBase = Number(cmd.slice(3)); playFoley('wood', options.sound()); render(); return }
      if (cmd.startsWith('cc:')) { cakeCream = Number(cmd.slice(3)); playFoley('pop', options.sound()); render(); return }
      if (cmd.startsWith('ct:')) { cakeTop = Number(cmd.slice(3)); playFoley('snap', options.sound()); render(); return }
      if (cmd.startsWith('bc:')) { bookColor = Number(cmd.slice(3)); playFoley('fabric', options.sound()); render(); return }
      if (cmd.startsWith('bh:')) { bookHero = Number(cmd.slice(3)); playFoley('wood', options.sound()); render(); return }
      if (cmd.startsWith('bt:')) { bookTheme = Number(cmd.slice(3)); playFoley('wood', options.sound()); render(); return }
      if (cmd.startsWith('tm:')) { toyModel = Number(cmd.slice(3)); playFoley('wood', options.sound()); render(); return }
      if (cmd.startsWith('tp:')) { toyPaint = Number(cmd.slice(3)); playFoley('pop', options.sound()); render(); return }
      if (cmd.startsWith('sc:')) { skateColor = Number(cmd.slice(3)); playFoley('wood', options.sound()); render(); return }
      if (cmd.startsWith('sg:')) { skateGear = Number(cmd.slice(3)); playFoley('snap', options.sound()); render(); return }

      if (cmd === 'sell-game') {
        const hero = GAME_HEROES[gameHero], world = GAME_WORLDS[gameWorld], mode = GAME_MODES[gameMode]
        const title = `《${hero[1]}${world[1]}${mode[1]}》`
        state.games.push({ id: makeId('game'), title, icon: hero[0], color: '#6ca4c9', price: 18, when: Date.now() })
        state.coins += 18; state.totalEarned += 18
        commit()
        playFoley('sparkle', options.sound())
        render()
        toastCenter(`🎮 游戏 ${title} 大受欢迎，卖出赚了 +18 🪙！`)
        render()
        return
      }
      if (cmd === 'sell-cake') {
        const base = CAKE_BASES[cakeBase], top = CAKE_TOPS[cakeTop]
        const earned = 16 + (state.staff.bearChef ? 4 : 0)
        state.cakes.push({ id: makeId('cake'), title: `${top[1]}${base[1]}`, icon: top[0], color: base[0], price: earned, when: Date.now() })
        state.coins += earned; state.totalEarned += earned
        commit()
        playFoley('sparkle', options.sound())
        render()
        toastCenter(`🎂 胖兔来了蛋糕店卖出了香甜蛋糕，入账 +${earned} 🪙！`, 'heart')
        render()
        return
      }
      if (cmd === 'sell-book') {
        const hero = BOOK_HEROES[bookHero], theme = BOOK_THEMES[bookTheme], col = BOOK_COLORS[bookColor]
        const title = `《${hero[1]}的${theme}》`
        const earned = 15 + (state.staff.catLibrarian ? 3 : 0)
        state.books.push({ id: makeId('book'), title, icon: hero[0], color: col, price: earned, when: Date.now(), kind: 'written' })
        state.coins += earned; state.totalEarned += earned
        commit()
        playFoley('sparkle', options.sound())
        render()
        toastCenter(`📖 胖兔写的 ${title} 上架就被买走啦，入账 +${earned} 🪙！`)
        render()
        return
      }
      if (cmd.startsWith('buy-book:')) {
        const bookId = cmd.slice(9)
        const found = STORE_BOOKS.find(item => item.id === bookId)
        if (!found || state.books.some(b => b.id === found.id) || state.coins < found.price) return
        state.coins -= found.price
        state.books.push({ id: found.id, title: found.title, icon: found.icon, color: found.color, price: found.price, when: Date.now(), kind: 'bought' })
        commit()
        playFoley('snap', options.sound())
        render()
        toastCenter(`📚 买进了 ${found.title}，书店书架更丰富啦！`)
        render()
        return
      }
      if (cmd === 'print-toy' && !printing) {
        printing = true
        playFoley('brush', options.sound())
        render()
        const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : 1100
        printTimer = window.setTimeout(() => {
          if (signal.aborted) return
          printing = false
          const model = TOY_MODELS[toyModel], paint = TOY_PAINTS[toyPaint]
          const earned = 20 + (state.staff.monkeyMaker ? 5 : 0)
          state.toys.push({ id: makeId('toy'), title: `${paint[1]}${model[1]}`, icon: model[0], color: paint[0], price: earned, when: Date.now() })
          state.coins += earned; state.totalEarned += earned
          commit()
          playFoley('sparkle', options.sound())
          render()
          toastCenter(`🖨️ 3D 打印并涂色完成！「${paint[1]}${model[1]}」卖出 +${earned} 🪙！`)
          render()
        }, delay)
        return
      }
      if (cmd === 'serve-skate') {
        const guest = SKATE_CUSTOMERS[skateCustomer]
        const earned = 16 + (state.staff.dogCoach ? 6 : 0)
        state.skateServed += 1
        state.coins += earned; state.totalEarned += earned
        skateCustomer = (skateCustomer + 1) % SKATE_CUSTOMERS.length
        commit()
        playFoley('sparkle', options.sound())
        render()
        toastCenter(`🛼 ${guest[0]} ${guest[1]}在胖兔来了轮滑店滑得好开心，入账 +${earned} 🪙！`)
        render()
      }
    },
    { signal },
  )

  if (!dialog.open) dialog.showModal()
  render()
  options.voice?.(tab === 'work' ? initialJob ? JOBS[selectedJob].voice : 'fatBunnyWork' : 'fatBunnyIntro')

  return () => {
    window.clearTimeout(printTimer)
    controller.abort()
    dialog.classList.remove('fat-bunny-dialog')
    dialog.removeAttribute('aria-label')
  }
}
