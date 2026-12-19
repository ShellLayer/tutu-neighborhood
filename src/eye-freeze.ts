import { tutuPortrait } from './art'
import { playFoley } from './foley'
import { shopArt } from './shop-art'
import { stopVoice } from './voice'
import { radio } from './home-radio'
import {
  loadFatBunny,
  REST_ACTIVITIES,
  saveFatBunny,
  staffDividend,
  type ActiveShift,
  type FatBunnyState,
} from './fat-bunny-store'

let overlay: HTMLElement | null = null
let tickTimer = 0
let keyBlocker: ((event: KeyboardEvent) => void) | null = null
let resumeCleanup: () => void = () => {}

function formatClock(sec: number) {
  const clamped = Math.max(0, Math.ceil(sec))
  const m = Math.floor(clamped / 60)
  const s = clamped % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function cleanupLock() {
  resumeCleanup()
  resumeCleanup = () => {}
  window.clearInterval(tickTimer)
  tickTimer = 0
  if (keyBlocker) {
    window.removeEventListener('keydown', keyBlocker, true)
    keyBlocker = null
  }
  const appRoot = document.getElementById('app')
  if (appRoot) appRoot.inert = false
  overlay?.remove()
  overlay = null
}

export function isEyeFrozen() {
  return !!overlay
}

export function mountEyeFreeze(
  shift: ActiveShift,
  soundEnabled: () => boolean,
  onFinished: (state: FatBunnyState, paid: boolean) => void,
  voice?: (cue: import('./voice').Cue) => void,
  parentOverride?: (onVerified: () => void) => void,
) {
  cleanupLock()
  stopVoice()
  radio.pause()
  const activity = REST_ACTIVITIES.find(item => item.id === shift.breakId) ?? REST_ACTIVITIES[0]

  const appRoot = document.getElementById('app')
  if (appRoot) appRoot.inert = true
  const openDialog = document.querySelector<HTMLDialogElement>('dialog[open]')
  if (openDialog) openDialog.close()

  keyBlocker = (event: KeyboardEvent) => {
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  window.addEventListener('keydown', keyBlocker, true)

  const root = document.createElement('div')
  root.className = 'eye-freeze-overlay'
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-label', `兔兔正在打工，${activity.name}休息中`)

  const circumference = 2 * Math.PI * 66
  root.innerHTML = `<div class="eye-freeze-clouds" aria-hidden="true"><i></i><i></i><i></i></div>
    <section class="eye-freeze-card">
      <div class="eye-badge">${shopArt('leaf', 'eye-badge-art')} 休息打工模式 · 离开屏幕中</div>
      <button type="button" class="eye-hear-btn" aria-label="再听一遍休息提示">${shopArt('ear')}</button>
      <div class="eye-break-activity"><span>${shopArt(activity.icon)}</span><b>${activity.name}</b></div>
      <div class="eye-stage">
        <div class="eye-ring-wrap">
          <svg class="eye-ring" viewBox="0 0 156 156" aria-hidden="true">
            <circle cx="78" cy="78" r="66" fill="none" stroke="#dcebd7" stroke-width="11"/>
            <circle class="eye-ring-fill" cx="78" cy="78" r="66" fill="none" stroke="#5da374" stroke-width="11"
              stroke-linecap="round" stroke-dasharray="${circumference.toFixed(1)}" stroke-dashoffset="0"
              transform="rotate(-90 78 78)"/>
          </svg>
          <div class="eye-actor">${tutuPortrait()}<span class="eye-job-icon" aria-hidden="true">${shopArt(shift.jobIcon)}</span></div>
        </div>
        <div class="eye-clock" aria-live="off">${formatClock(shift.durationSec)}</div>
      </div>
      <h2>兔兔出发「${shift.jobName}」啦！</h2>
      <p class="eye-tip">${activity.tips[0]}</p>
      <p class="eye-lock-note">按设备真实时间计时，锁屏或待机也算休息；醒来后自动结算工资。</p>
      <div class="eye-reward-box" hidden></div>
      <div class="eye-parent-bar">
        <button type="button" class="eye-parent-unlock" aria-label="家长输入四位家长码可提前结束休息">
          <span class="unlock-fill"></span>
          <b>🔐 找家长 · 输入家长码</b>
        </button>
      </div>
    </section>`

  document.body.append(root)
  overlay = root

  const clockEl = root.querySelector<HTMLElement>('.eye-clock')!
  const ringFill = root.querySelector<SVGCircleElement>('.eye-ring-fill')!
  const tipEl = root.querySelector<HTMLElement>('.eye-tip')!
  const rewardBox = root.querySelector<HTMLElement>('.eye-reward-box')!
  const lockNote = root.querySelector<HTMLElement>('.eye-lock-note')!
  const heading = root.querySelector<HTMLElement>('h2')!
  const parentBar = root.querySelector<HTMLElement>('.eye-parent-bar')!
  const unlockBtn = root.querySelector<HTMLButtonElement>('.eye-parent-unlock')!
  const hearBtn = root.querySelector<HTMLButtonElement>('.eye-hear-btn')!
  hearBtn.addEventListener('click', () => voice?.(activity.cue))
  voice?.(activity.cue)

  let finished = false
  let parentRequested = false

  function showPayday() {
    if (finished) return
    finished = true
    window.clearInterval(tickTimer)
    tickTimer = 0
    clockEl.textContent = '00:00'
    ringFill.style.strokeDashoffset = circumference.toFixed(1)
    playFoley('sparkle', soundEnabled())

    const state = loadFatBunny()
    const dividend = staffDividend(state)
    const totalPay = shift.reward + dividend.total
    state.coins += totalPay
    state.totalEarned += totalPay
    state.restCount += 1
    state.restMinutes += shift.minutes
    state.activeShift = null
    saveFatBunny(state)
    voice?.('fatBunnyPayday')

    heading.textContent = `${activity.name}完成，发工资啦！`
    tipEl.textContent = `获得「${activity.name}小达人」徽章！休息和打工都完成啦！`
    lockNote.hidden = true
    parentBar.hidden = true
    const staffRows = dividend.lines
      .map(line => `<li>${shopArt(line.icon, 'payday-staff-art')} ${line.name}（${line.staff}）分红 <b>+${line.bonus} 🪙</b></li>`)
      .join('')
    rewardBox.hidden = false
    rewardBox.innerHTML = `<div class="payday-total">+${totalPay} 🪙</div>
      <ul class="payday-list">
        <li>${shopArt(shift.jobIcon, 'payday-job-art')} 兔兔「${shift.jobName}」工资 <b>+${shift.reward} 🪙</b></li>
        ${staffRows}
      </ul>
      <button type="button" class="payday-claim">${shopArt('coin', 'payday-coin-art')} 收进钱包，去胖兔来了！</button>`
    rewardBox.querySelector<HTMLButtonElement>('.payday-claim')!.addEventListener('click', () => {
      playFoley('snap', soundEnabled())
      cleanupLock()
      onFinished(state, true)
    })
  }

  function updateTick() {
    const elapsedSec = (Date.now() - shift.startedAt) / 1000
    const remaining = shift.durationSec - elapsedSec
    if (remaining <= 0) {
      showPayday()
      return
    }
    clockEl.textContent = formatClock(remaining)
    const ratio = Math.max(0, Math.min(1, elapsedSec / shift.durationSec))
    ringFill.style.strokeDashoffset = (circumference * ratio).toFixed(1)
    const tipIdx = Math.floor(elapsedSec / 12) % activity.tips.length
    if (tipEl.textContent !== activity.tips[tipIdx]) tipEl.textContent = activity.tips[tipIdx]
  }

  unlockBtn.addEventListener('click', () => {
    if (finished || parentRequested) return
    parentRequested = true
    cleanupLock()
    parentOverride?.(() => {
      const state = loadFatBunny()
      state.activeShift = null
      saveFatBunny(state)
      onFinished(state, false)
    })
  })

  updateTick()
  if (!finished) tickTimer = window.setInterval(updateTick, 250)
  const resume = () => { if (!document.hidden) updateTick() }
  document.addEventListener('visibilitychange', resume)
  window.addEventListener('pageshow', resume)
  window.addEventListener('focus', resume)
  resumeCleanup = () => {
    document.removeEventListener('visibilitychange', resume)
    window.removeEventListener('pageshow', resume)
    window.removeEventListener('focus', resume)
  }
}

export function resumeEyeFreezeIfNeeded(
  soundEnabled: () => boolean,
  onFinished: (state: FatBunnyState, paid: boolean) => void,
  voice?: (cue: import('./voice').Cue) => void,
  parentOverride?: (onVerified: () => void) => void,
) {
  const state = loadFatBunny()
  if (state.activeShift) {
    mountEyeFreeze(state.activeShift, soundEnabled, onFinished, voice, parentOverride)
    return true
  }
  return false
}
