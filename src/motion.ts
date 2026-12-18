// Small motion layer built on the Web Animations API and CSS `linear()`
// springs. It gives every toy the same physical feel without pulling a
// runtime into the first bundle.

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

export function withViewTransition(update: () => void) {
  const root = document as Document & { startViewTransition?: (callback: () => void) => void }
  if (reducedMotion() || !root.startViewTransition) {
    update()
    return
  }
  root.startViewTransition(update)
}
