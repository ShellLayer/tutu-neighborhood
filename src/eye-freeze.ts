import { tutuPortrait } from './art'
import { playFoley } from './foley'
import { stopVoice } from './voice'
import { radio } from './home-radio'
import {
  loadFatBunny,
  saveFatBunny,
  staffDividend,
  type ActiveShift,
  type FatBunnyState,
} from './fat-bunny-store'

const EYE_TIPS = [
  '小眼睛看看窗外远处的绿树或蓝天吧 🌿',
  '轻轻眨一眨眼睛，伸个大大的懒腰 🙆‍♀️',
  '喝一口温水，走一走，让眼睛休息一下 💧',
  '看看房间里远处的东西，兔兔正在努力挣金币哦 👀',
]

let overlay: HTMLElement | null = null
let tickTimer = 0
let holdTimer = 0
let keyBlocker: ((event: KeyboardEvent) => void) | null = null

function formatClock(sec: number) {
  const clamped = Math.max(0, Math.ceil(sec))
  const m = Math.floor(clamped / 60)
  const s = clamped % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function cleanupLock() {
  window.clearInterval(tickTimer)
  window.clearInterval(holdTimer)
  tickTimer = 0
  holdTimer = 0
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
) {
  cleanupLock()
  stopVoice()
  radio.pause()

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
  root.setAttribute('aria-label', '兔兔正在打工，护眼休息模式')

  const circumference = 2 * Math.PI * 66
  root.innerHTML = `<div class="eye-freeze-clouds" aria-hidden="true"><i></i><i></i><i></i></div>
    <section class="eye-freeze-card">
      <div class="eye-badge">🌿 护眼冷冻模式 · 休息眼睛中</div>
      <div class="eye-stage">
        <div class="eye-ring-wrap">
          <svg class="eye-ring" viewBox="0 0 156 156" aria-hidden="true">
            <circle cx="78" cy="78" r="66" fill="none" stroke="#dcebd7" stroke-width="11"/>
            <circle class="eye-ring-fill" cx="78" cy="78" r="66" fill="none" stroke="#5da374" stroke-width="11"
              stroke-linecap="round" stroke-dasharray="${circumference.toFixed(1)}" stroke-dashoffset="0"
              transform="rotate(-90 78 78)"/>
          </svg>
          <div class="eye-actor">${tutuPortrait()}<span class="eye-job-icon" aria-hidden="true">${shift.jobIcon}</span></div>
        </div>
        <div class="eye-clock" aria-live="off">${formatClock(shift.durationSec)}</div>
      </div>
      <h2>兔兔正在「${shift.jobName}」挣金币…</h2>
      <p class="eye-tip">${EYE_TIPS[0]}</p>
      <p class="eye-lock-note">打工期间画面已冷冻锁定，不能动电脑，倒计时结束自动发工资！</p>
      <div class="eye-reward-box" hidden></div>
      <div class="eye-parent-bar">
        <button type="button" class="eye-parent-unlock" aria-label="家长长按3秒可提前结束护眼休息">
          <span class="unlock-fill"></span>
          <b>🔒 家长长按 3 秒提前结束</b>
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
  const unlockFill = root.querySelector<HTMLElement>('.unlock-fill')!

  let finished = false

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

    heading.textContent = '打工完成，发工资啦！🎉'
    tipEl.textContent = '小眼睛休息得好棒！快收下胖兔金币去买生产工具吧！'
    lockNote.hidden = true
    parentBar.hidden = true
    const staffRows = dividend.lines
      .map(line => `<li>${line.icon} ${line.name}（${line.staff}）分红 <b>+${line.bonus} 🪙</b></li>`)
      .join('')
    rewardBox.hidden = false
    rewardBox.innerHTML = `<div class="payday-total">+${totalPay} 🪙</div>
      <ul class="payday-list">
        <li>${shift.jobIcon} 兔兔「${shift.jobName}」工资 <b>+${shift.reward} 🪙</b></li>
        ${staffRows}
      </ul>
      <button type="button" class="payday-claim">🪙 收进钱包，去胖兔来了！</button>`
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
    const tipIdx = Math.floor(elapsedSec / 12) % EYE_TIPS.length
    if (tipEl.textContent !== EYE_TIPS[tipIdx]) tipEl.textContent = EYE_TIPS[tipIdx]
  }

  // Parent hold-for-3-seconds emergency unlock.
  let holdStart = 0
  const cancelHold = () => {
    window.clearInterval(holdTimer)
    holdTimer = 0
    holdStart = 0
    unlockFill.style.width = '0%'
  }
  unlockBtn.addEventListener('pointerdown', event => {
    if (!event.isPrimary || finished) return
    holdStart = Date.now()
    window.clearInterval(holdTimer)
    holdTimer = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - holdStart) / 3000) * 100)
      unlockFill.style.width = pct.toFixed(1) + '%'
      if (pct >= 100) {
        cancelHold()
        const state = loadFatBunny()
        state.activeShift = null
        saveFatBunny(state)
        cleanupLock()
        onFinished(state, false)
      }
    }, 50)
  })
  unlockBtn.addEventListener('pointerup', cancelHold)
  unlockBtn.addEventListener('pointerleave', cancelHold)
  unlockBtn.addEventListener('pointercancel', cancelHold)

  updateTick()
  if (!finished) tickTimer = window.setInterval(updateTick, 250)
}

export function resumeEyeFreezeIfNeeded(
  soundEnabled: () => boolean,
  onFinished: (state: FatBunnyState, paid: boolean) => void,
  voice?: (cue: import('./voice').Cue) => void,
) {
  const state = loadFatBunny()
  if (state.activeShift) {
    mountEyeFreeze(state.activeShift, soundEnabled, onFinished, voice)
    return true
  }
  return false
}
