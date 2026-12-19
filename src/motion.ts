// Small motion layer built on the Web Animations API and CSS `linear()`
// springs. It gives every toy the same physical feel without pulling a
// runtime into the first bundle.
import { spawnBurst, type BurstKind } from './tactile'

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const supportsLinear = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('animation-timing-function', 'linear(0, 1)')

export function haptic(pattern: number | number[] = 8) {
  try { navigator.vibrate?.(pattern) } catch {}
}

export const spring = () =>
  supportsLinear
    ? 'linear(0, 0.008, 0.032 2.4%, 0.071 4.8%, 0.124 7.2%, 0.253 11.4%, 0.397 14.8%, 0.569 18.4%, 0.769 22.2%, 0.892 25.4%, 0.973 28.2%, 1.013 30.8%, 1.022 34.4%, 1.017 38.2%, 0.999 43.4%, 0.982 49.2%, 0.973 56%, 0.973 64%, 0.982 74.4%, 0.995 88%, 1)'
    : 'cubic-bezier(.34, 1.56, .64, 1)'

export function popIn(element: Element, scale = 0.9) {
  if (reducedMotion() || !element.animate) return
  element.animate(
    [
      { opacity: 0, transform: `translateY(10px) scale(${scale})` },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ],
    { duration: 420, easing: spring(), fill: 'both' },
  )
}

export function bounce(element: Element, height = 10) {
  if (reducedMotion() || !element.animate) return
  element.animate(
    [
      { transform: 'translateY(0)' },
      { transform: `translateY(-${height}px) scale(1.04)` },
      { transform: 'translateY(0) scale(1)' },
    ],
    { duration: 520, easing: spring() },
  )
}

export function pulse(element: Element) {
  if (reducedMotion() || !element.animate) return
  element.animate([{ opacity: .55 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' })
}

export function shake(element: Element) {
  if (reducedMotion() || !element.animate) return
  element.animate(
    [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-7px) rotate(-1.5deg)' },
      { transform: 'translateX(7px) rotate(1.5deg)' },
      { transform: 'translateX(-4px)' },
      { transform: 'translateX(0)' },
    ],
    { duration: 360, easing: 'ease-out' },
  )
}

export function celebrate(element: Element) {
  if (reducedMotion() || !element.animate) return
  const pieces = element.querySelectorAll<HTMLElement>('.town-card, .touch-piece, .found-items, .crafted')
  pieces.forEach((piece, index) => {
    piece.animate(
      [
        { transform: 'translateY(0) rotate(0)' },
        { transform: 'translateY(-8px) rotate(-2deg)' },
        { transform: 'translateY(0) rotate(0)' },
      ],
      { duration: 520, delay: index * 45, easing: spring() },
    )
  })
}

const feedbackSelector = '[data-town],[data-studio],[data-toy],[data-arc],[data-hit],.story-opt,.table-cta,.family-seat,.guest-plate'
const feedbackRoot = '.town-dialog,.studio-dialog,.activity-dialog,.arc-dialog,.fat-bunny-dialog'
const openFeedbackRoot = '.town-dialog[open],.studio-dialog[open],.activity-dialog[open],.arc-dialog[open],.fat-bunny-dialog[open]'

function burstKind(target: Element, host: Element): BurstKind {
  const game = target.closest('[data-town-game]')?.getAttribute('data-town-game')
    ?? host.querySelector('[data-town-game]')?.getAttribute('data-town-game') ?? ''
  if (/sand|dig|fossil/.test(game)) return 'sand'
  if (/wash|bath|bubble|pond|duck|fish|water|reef/.test(game)) return 'bubble'
  if (/tea|heart|hug|share|bear|brave/.test(game)) return 'heart'
  return 'sparkle'
}

export function installInteractionMotion() {
  let pressed: { target: HTMLElement; animation: Animation } | undefined
  const release = () => {
    const current = pressed
    pressed = undefined
    if (!current) return
    current.animation.cancel()
    if (!current.target.isConnected || reducedMotion()) return
    current.target.animate(
      [{ scale: '.96' }, { scale: '1' }],
      { duration: 220, easing: spring() },
    )
  }
  document.addEventListener('pointerdown', event => {
    if (reducedMotion() || event.button !== 0) return
    const target = (event.target as Element).closest<HTMLElement>('button')
    if (!target || target.matches(':disabled')) return
    release()
    const animation = target.animate(
      [{ scale: '1' }, { scale: '.96' }],
      { duration: 100, easing: 'ease-out', fill: 'forwards' },
    )
    pressed = { target, animation }
  }, { passive: true, capture: true })
  document.addEventListener('pointerup', release, true)
  document.addEventListener('pointercancel', release, true)
  window.addEventListener('blur', release)

  document.addEventListener('click', event => {
    const target = (event.target as Element).closest<HTMLElement>(feedbackSelector)
    if (!target || target.matches(':disabled')) return
    const host = target.closest<HTMLElement>(feedbackRoot) ?? document.querySelector<HTMLElement>(openFeedbackRoot)
    if (!host || reducedMotion()) return
    const key = target.dataset.town ?? target.dataset.studio ?? target.dataset.toy ?? target.dataset.arc ?? target.dataset.hit
    const fresh = key ? host.querySelector<HTMLElement>(`[data-town="${key}"],[data-studio="${key}"],[data-toy="${key}"],[data-arc="${key}"],[data-hit="${key}"]`) : undefined
    bounce(fresh ?? target, 3)
    const box = (fresh ?? target).getBoundingClientRect()
    const x = event.clientX || box.left + box.width / 2
    const y = event.clientY || box.top + box.height / 2
    spawnBurst(host, x, y, burstKind(target, host))
  })
}

export function withViewTransition(update: () => void) {
  const root = document as Document & { startViewTransition?: (callback: () => void) => void }
  if (reducedMotion() || !root.startViewTransition) {
    update()
    return
  }
  root.startViewTransition(update)
}
