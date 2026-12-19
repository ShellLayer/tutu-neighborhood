import type { FoleyKind } from './foley'
import type { Point } from './state'
import { spawnBurst } from './tactile'

type Foley = (kind: FoleyKind) => void

const haptic = (pattern: number | number[] = 8) => {
  try { navigator.vibrate?.(pattern) } catch {}
}

const suppressClick = (button: HTMLElement) => {
  const stop = (event: Event) => { event.stopPropagation(); event.preventDefault() }
  button.addEventListener('click', stop, { capture: true, once: true })
  window.setTimeout(() => button.removeEventListener('click', stop, true), 400)
}

const ghostFor = (button: HTMLElement) => {
  const ghost = document.createElement('div')
  ghost.className = 'drag-ghost'
  ghost.setAttribute('aria-hidden', 'true')
  ghost.innerHTML = button.innerHTML
  document.body.append(ghost)
  return ghost
}

// Drag a toy token onto one of several pockets. A plain tap still works:
// the click handler in each game remains the accessible fallback.
export function bindDragToTargets(options: {
  root: HTMLElement
  sourcesSelector: string
  targetsSelector: string
  signal: AbortSignal
  foley?: Foley
  burst?: boolean
  idAttribute?: 'town' | 'studio' | 'toy'
  onDrop: (id: string, target: string, clientX: number, clientY: number) => void
}) {
  const { root, sourcesSelector, targetsSelector, signal, foley, onDrop, idAttribute = 'town' } = options
  let drag: {
    pointerId: number
    button: HTMLButtonElement
    id: string
    startX: number
    startY: number
    moved: boolean
    ghost?: HTMLElement
    hot?: HTMLElement
  } | null = null

  const clearHot = () => {
    root.querySelectorAll<HTMLElement>(targetsSelector).forEach(el => el.classList.remove('drop-ready', 'drop-hot'))
  }
  const hotAt = (x: number, y: number) => {
    let best: HTMLElement | undefined
    let bestDistance = Infinity
    root.querySelectorAll<HTMLElement>(targetsSelector).forEach(el => {
      const box = el.getBoundingClientRect()
      const pad = 26
      if (x < box.left - pad || x > box.right + pad || y < box.top - pad || y > box.bottom + pad) return
      const distance = Math.hypot(x - (box.left + box.width / 2), y - (box.top + box.height / 2))
      if (distance < bestDistance) { bestDistance = distance; best = el }
    })
    return best
  }

  root.querySelectorAll<HTMLElement>(sourcesSelector).forEach(el => { el.style.touchAction = 'none' })
  root.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return
    const button = (event.target as Element).closest<HTMLButtonElement>(sourcesSelector)
    if (!button || button.disabled) return
    const id = button.dataset[idAttribute]
    if (!id) return
    try { button.setPointerCapture(event.pointerId) } catch {}
    drag = { pointerId: event.pointerId, button, id, startX: event.clientX, startY: event.clientY, moved: false }
  }, { signal })

  window.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointerId) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.moved && Math.hypot(dx, dy) > 9) {
      drag.moved = true
      drag.button.classList.add('dragging-source')
      drag.ghost = ghostFor(drag.button)
      root.querySelectorAll<HTMLElement>(targetsSelector).forEach(el => el.classList.add('drop-ready'))
      foley?.('wood')
    }
    if (!drag.moved || !drag.ghost) return
    drag.ghost.style.left = event.clientX + 'px'
    drag.ghost.style.top = event.clientY + 'px'
    const hot = hotAt(event.clientX, event.clientY)
    if (hot !== drag.hot) {
      drag.hot?.classList.remove('drop-hot')
      hot?.classList.add('drop-hot')
      drag.hot = hot
    }
  }, { signal })

  const finish = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return
    const current = drag
    drag = null
    current.hot?.classList.remove('drop-hot')
    current.ghost?.remove()
    current.button.classList.remove('dragging-source')
    clearHot()
    if (!current.moved) return
    suppressClick(current.button)
    const hot = hotAt(event.clientX, event.clientY)
    if (hot) {
      foley?.('snap')
      haptic()
      if (options.burst !== false) {
        const host = root.closest<HTMLElement>('dialog') ?? root
        spawnBurst(host, event.clientX, event.clientY, 'sparkle')
      }
      onDrop(current.id, hot.dataset.drop ?? hot.dataset.town ?? '', event.clientX, event.clientY)
    }
  }
  window.addEventListener('pointerup', finish, { signal })
  window.addEventListener('pointercancel', () => {
    drag?.ghost?.remove()
    drag?.button.classList.remove('dragging-source')
    drag = null
    clearHot()
  }, { signal })
  signal.addEventListener('abort', () => {
    drag?.ghost?.remove()
    drag?.button.classList.remove('dragging-source')
    drag = null
    clearHot()
  }, { once: true })
}

// Follow a finger along a painted route. Progress is the distance walked
// divided by the whole path, so a child can never "fall off" the road.
export function bindPathTrace(options: {
  surface: HTMLElement
  path: Point[]
  signal: AbortSignal
  onProgress: (progress: number, point: Point) => void
  onReach?: (index: number) => void
  onTap?: (point: Point) => void
  stops?: number[]
}) {
  const { surface, path, signal, onProgress, onReach, onTap, stops = [] } = options
  surface.style.touchAction = 'none'
  let active = false
  let pointerId = -1
  let reached = 0
  let moved = false
  let startX = 0
  let startY = 0
  const reachedStops = new Set<number>()
  const lengths: number[] = [0]
  for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
  const total = lengths.at(-1) || 1

  const project = (x: number, y: number) => {
    let best = { distance: Infinity, progress: 0, point: path[0] as Point }
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1], [bx, by] = path[i]
      const spanX = bx - ax, spanY = by - ay
      const length = spanX * spanX + spanY * spanY || 1
      const t = Math.max(0, Math.min(1, ((x - ax) * spanX + (y - ay) * spanY) / length))
      const px = ax + spanX * t, py = ay + spanY * t
      const distance = Math.hypot(x - px, y - py)
      if (distance < best.distance) best = { distance, progress: (lengths[i - 1] + Math.sqrt(length) * t) / total, point: [px, py] }
    }
    return best
  }

  const local = (event: PointerEvent) => {
    const box = surface.getBoundingClientRect()
    return [((event.clientX - box.left) / box.width) * 100, ((event.clientY - box.top) / box.height) * 100] as Point
  }

  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    active = true
    pointerId = event.pointerId
    moved = false
    startX = event.clientX
    startY = event.clientY
    try { surface.setPointerCapture(pointerId) } catch {}
  }, { signal })

  surface.addEventListener('pointermove', event => {
    if (!active || event.pointerId !== pointerId) return
    const [x, y] = local(event)
    if (Math.hypot(event.clientX - startX, event.clientY - startY) > 8) moved = true
    const spot = project(x, y)
    if (spot.progress >= reached) {
      reached = spot.progress
      onProgress(reached, spot.point)
      stops.forEach((at, index) => {
        if (reached >= at && !reachedStops.has(index)) {
          reachedStops.add(index)
          haptic()
          const box = surface.getBoundingClientRect()
          const host = surface.closest<HTMLElement>('dialog') ?? surface
          spawnBurst(host, box.left + spot.point[0] / 100 * box.width, box.top + spot.point[1] / 100 * box.height, 'sparkle')
          onReach?.(index)
        }
      })
    }
  }, { signal })

  const stop = (event: PointerEvent) => {
    if (!active || event.pointerId !== pointerId) return
    active = false
    if (!moved) {
      onTap?.(local(event))
      return
    }
    suppressClick(surface)
  }
  surface.addEventListener('pointerup', stop, { signal })
  surface.addEventListener('pointercancel', () => { active = false }, { signal })
}

// Tilt a watering can over a pot: the longer the child holds it there,
// the more water pours, and the plant visibly grows.
export function bindPour(options: {
  handle: HTMLElement
  target: HTMLElement
  signal: AbortSignal
  onPour: (amount: number) => void
  onComplete: () => void
  foley?: Foley
}) {
  const { handle, target, signal, onPour, onComplete, foley } = options
  handle.style.touchAction = 'none'
  let active = false
  let pointerId = -1
  let amount = 0
  let frame = 0
  let lastTime = 0
  let started = false
  let lastX = 0
  let lastY = 0
  let lastSplashAt = 0

  const over = (x: number, y: number) => {
    const box = target.getBoundingClientRect()
    const pad = 30
    return x >= box.left - pad && x <= box.right + pad && y >= box.top - pad && y <= box.bottom + pad
  }
  const tick = (time: number) => {
    if (!active) return
    if (lastTime && over(lastX, lastY)) amount = Math.min(1, amount + (time - lastTime) / 900)
    lastTime = time
    onPour(amount)
    if (amount >= 1) {
      active = false
      const box = target.getBoundingClientRect()
      spawnBurst(target, box.left + box.width / 2, box.top + box.height / 2, 'bubble')
      onComplete()
      return
    }
    frame = requestAnimationFrame(tick)
  }
  handle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    active = true
    pointerId = event.pointerId
    amount = 0
    lastTime = 0
    started = true
    lastX = event.clientX
    lastY = event.clientY
    handle.classList.add('pouring')
    try { handle.setPointerCapture(pointerId) } catch {}
    frame = requestAnimationFrame(tick)
  }, { signal })
  handle.addEventListener('pointermove', event => {
    if (!active || event.pointerId !== pointerId) return
    lastX = event.clientX
    lastY = event.clientY
    handle.style.setProperty('--tilt', over(event.clientX, event.clientY) ? '48deg' : '0deg')
    if (over(event.clientX, event.clientY) && performance.now() - lastSplashAt > 260) {
      lastSplashAt = performance.now()
      foley?.('splash')
    }
    else { amount = Math.max(0, amount - .08); onPour(amount) }
  }, { signal })
  const release = (event: PointerEvent) => {
    if (!active || event.pointerId !== pointerId) return
    active = false
    cancelAnimationFrame(frame)
    handle.classList.remove('pouring')
    handle.style.setProperty('--tilt', '0deg')
    if (started) suppressClick(handle)
  }
  handle.addEventListener('pointerup', release, { signal })
  handle.addEventListener('pointercancel', release, { signal })
  signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true })
}

// Pull two ends of a piece of dough apart.
export function bindStretch(options: {
  handle: HTMLElement
  signal: AbortSignal
  onStretch: (amount: number) => void
  onComplete: () => void
  foley?: Foley
}) {
  const { handle, signal, onStretch, onComplete, foley } = options
  handle.style.touchAction = 'none'
  let active = false
  let pointerId = -1
  let startX = 0
  let amount = 0
  let moved = false
  let lastSoundAmount = 0
  handle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    active = true
    pointerId = event.pointerId
    startX = event.clientX
    amount = 0
    moved = false
    lastSoundAmount = 0
    try { handle.setPointerCapture(pointerId) } catch {}
  }, { signal })
  handle.addEventListener('pointermove', event => {
    if (!active || event.pointerId !== pointerId) return
    const span = Math.max(120, handle.parentElement ? handle.parentElement.clientWidth * .35 : 160)
    amount = Math.max(0, Math.min(1, Math.abs(event.clientX - startX) / span))
    if (amount > .05) moved = true
    onStretch(amount)
    if (amount - lastSoundAmount > .18) {
      lastSoundAmount = amount
      foley?.('fabric')
    }
    if (amount >= 1) {
      active = false
      const box = handle.getBoundingClientRect()
      spawnBurst(handle, box.left + box.width / 2, box.top + box.height / 2, 'sparkle')
      onComplete()
    }
  }, { signal })
  const release = (event: PointerEvent) => {
    if (!active || event.pointerId !== pointerId) return
    active = false
    if (moved) suppressClick(handle)
  }
  handle.addEventListener('pointerup', release, { signal })
  handle.addEventListener('pointercancel', release, { signal })
}
