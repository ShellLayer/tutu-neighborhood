import type { FoleyKind } from './foley'

export type BurstKind = 'sparkle' | 'bubble' | 'sand' | 'heart'

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const haptic = (pattern: number | number[] = 8) => {
  try { navigator.vibrate?.(pattern) } catch {}
}

export function spawnBurst(container: HTMLElement, clientX: number, clientY: number, kind: BurstKind = 'sparkle') {
  if (reducedMotion()) return
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative'
  const rect = container.getBoundingClientRect()
  const originX = clientX - rect.left
  const originY = clientY - rect.top
  const layer = document.createElement('div')
  layer.className = 'tactile-burst'
  layer.setAttribute('aria-hidden', 'true')
  layer.style.left = originX + 'px'
  layer.style.top = originY + 'px'

  const shapes: Record<BurstKind, string[]> = {
    sparkle: ['star', 'star', 'diamond', 'dot'],
    bubble: ['bubble', 'bubble', 'bubble', 'dot'],
    sand: ['dot', 'dot', 'diamond', 'dot'],
    heart: ['heart', 'star', 'heart', 'dot'],
  }
  const colors: Record<BurstKind, string[]> = {
    sparkle: ['#ffcf52', '#ff9b71', '#88d4ab', '#7fc7e8'],
    bubble: ['#ffffff', '#c8f4ff', '#e4fbff', '#b2ebfa'],
    sand: ['#e7c477', '#d8ae61', '#f3dca0', '#c9994e'],
    heart: ['#f48ca3', '#ffbf69', '#f7a9bc', '#ffe08a'],
  }
  const count = kind === 'sand' ? 7 : 6
  for (let index = 0; index < count; index++) {
    const angle = (Math.PI * 2 * index) / count + (Math.random() - 0.5) * 0.45
    const dist = (kind === 'sand' ? 24 : 30) + Math.random() * 24
    const dot = document.createElement('span')
    dot.className = 'burst-' + shapes[kind][index % 4]
    dot.style.color = colors[kind][index % 4]
    dot.style.setProperty('--dx', Math.cos(angle) * dist + 'px')
    dot.style.setProperty('--dy', Math.sin(angle) * dist - (kind === 'bubble' ? 22 : 8) + 'px')
    layer.append(dot)
  }
  container.append(layer)
  window.setTimeout(() => layer.remove(), 580)
}

export function bindDragToZone(options: {
  root: HTMLElement
  sourcesSelector: string
  targetSelector: string
  signal: AbortSignal
  foley?: (kind: FoleyKind) => void
  burst?: boolean
  onDrop: (id: string, clientX: number, clientY: number) => void
}) {
  const { root, sourcesSelector, targetSelector, signal, foley, onDrop } = options
  let activeDrag: {
    pointerId: number
    button: HTMLButtonElement
    id: string
    startX: number
    startY: number
    moved: boolean
    ghost?: HTMLElement
  } | null = null

  const targetEl = () => root.querySelector<HTMLElement>(targetSelector)

  root.querySelectorAll<HTMLElement>(sourcesSelector).forEach(el => { el.style.touchAction = 'none' })

  const inDropZone = (posX: number, posY: number) => {
    const target = targetEl()
    if (!target) return false
    const box = target.getBoundingClientRect()
    const padX = Math.max(28, box.width * 0.25)
    const padY = Math.max(28, box.height * 0.25)
    return posX >= box.left - padX && posX <= box.right + padX && posY >= box.top - padY && posY <= box.bottom + padY
  }

  const cleanup = () => {
    if (!activeDrag) return
    activeDrag.ghost?.remove()
    activeDrag.button.classList.remove('dragging-source')
    targetEl()?.classList.remove('drop-ready', 'drop-hot')
    activeDrag = null
  }

  root.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || activeDrag) return
    const button = (event.target as Element).closest<HTMLButtonElement>(sourcesSelector)
    if (!button || button.disabled || !button.dataset.town) return
    try { button.setPointerCapture(event.pointerId) } catch {}
    activeDrag = {
      pointerId: event.pointerId,
      button,
      id: button.dataset.town,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    }
  }, { signal })

  window.addEventListener('pointermove', event => {
    if (!activeDrag || event.pointerId !== activeDrag.pointerId) return
    const dx = event.clientX - activeDrag.startX
    const dy = event.clientY - activeDrag.startY
    if (!activeDrag.moved && Math.hypot(dx, dy) > 10) {
      activeDrag.moved = true
      activeDrag.button.classList.add('dragging-source')
      const ghost = document.createElement('div')
      ghost.className = 'drag-ghost'
      ghost.setAttribute('aria-hidden', 'true')
      ghost.innerHTML = activeDrag.button.innerHTML
      document.body.append(ghost)
      activeDrag.ghost = ghost
      targetEl()?.classList.add('drop-ready')
      foley?.('wood')
    }
    if (!activeDrag.moved || !activeDrag.ghost) return
    activeDrag.ghost.style.left = event.clientX + 'px'
    activeDrag.ghost.style.top = event.clientY + 'px'
    targetEl()?.classList.toggle('drop-hot', inDropZone(event.clientX, event.clientY))
  }, { signal })

  const finish = (event: PointerEvent) => {
    if (!activeDrag || event.pointerId !== activeDrag.pointerId) return
    const drag = activeDrag
    cleanup()
    if (!drag.moved) return
    const suppressClick = (clickEvent: Event) => {
      clickEvent.stopPropagation()
      clickEvent.preventDefault()
    }
    drag.button.addEventListener('click', suppressClick, { capture: true, once: true })
    window.setTimeout(() => drag.button.removeEventListener('click', suppressClick, true), 400)
    if (inDropZone(event.clientX, event.clientY)) {
      foley?.('snap')
      haptic()
      if (options.burst !== false) {
        const host = root.closest<HTMLElement>('dialog') ?? root
        spawnBurst(host, event.clientX, event.clientY, 'sparkle')
      }
      onDrop(drag.id, event.clientX, event.clientY)
    }
  }

  window.addEventListener('pointerup', finish, { signal })
  window.addEventListener('pointercancel', () => cleanup(), { signal })
  signal.addEventListener('abort', cleanup, { once: true })
}

export function bindPullUp(options: {
  handle: HTMLElement
  sheet: HTMLElement
  signal: AbortSignal
  foley?: (kind: FoleyKind) => void
  onComplete: (clientX: number, clientY: number) => void
}) {
  const { handle, sheet, signal, foley, onComplete } = options
  handle.style.touchAction = 'none'
  let dragging = false
  let pointerId = -1
  let startY = 0
  let progress = 0
  let lastSoundProgress = 0
  let moved = false

  const applyProgress = (value: number) => {
    progress = Math.max(0, Math.min(1, value))
    sheet.style.setProperty('--pull', progress.toFixed(3))
    handle.style.setProperty('--pull', progress.toFixed(3))
    handle.classList.toggle('pulling', dragging)
  }

  handle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    dragging = true
    pointerId = event.pointerId
    startY = event.clientY
    moved = false
    lastSoundProgress = 0
    try { handle.setPointerCapture(pointerId) } catch {}
  }, { signal })

  handle.addEventListener('pointermove', event => {
    if (!dragging || event.pointerId !== pointerId) return
    const deltaY = startY - event.clientY
    if (Math.abs(deltaY) > 8) moved = true
    const span = Math.max(95, sheet.parentElement ? sheet.parentElement.clientHeight * 0.42 : 120)
    applyProgress(deltaY / span)
    if (progress - lastSoundProgress > 0.22) {
      lastSoundProgress = progress
      foley?.('fabric')
    }
    if (progress >= 0.85) {
      dragging = false
      applyProgress(1)
      foley?.('fabric')
      haptic()
      spawnBurst(sheet, event.clientX, event.clientY, 'sparkle')
      onComplete(event.clientX, event.clientY)
    }
  }, { signal })

  const release = (event: PointerEvent) => {
    if (!dragging || event.pointerId !== pointerId) return
    dragging = false
    if (!moved) {
      applyProgress(0)
      return
    }
    const suppressClick = (clickEvent: Event) => {
      clickEvent.stopPropagation()
      clickEvent.preventDefault()
    }
    handle.addEventListener('click', suppressClick, { capture: true, once: true })
    window.setTimeout(() => handle.removeEventListener('click', suppressClick, true), 400)
    if (progress >= 0.45) {
      applyProgress(1)
      foley?.('fabric')
      onComplete(event.clientX, event.clientY)
    } else {
      applyProgress(0)
    }
  }

  handle.addEventListener('pointerup', release, { signal })
  handle.addEventListener('pointercancel', () => { dragging = false; applyProgress(0) }, { signal })
}

export function bindSlideCurtain(options: {
  handle: HTMLElement
  curtain: HTMLElement
  signal: AbortSignal
  foley?: (kind: FoleyKind) => void
  onComplete: (clientX: number, clientY: number) => void
}) {
  const { handle, curtain, signal, foley, onComplete } = options
  handle.style.touchAction = 'none'
  let dragging = false
  let pointerId = -1
  let startX = 0
  let progress = 0
  let lastSound = 0
  let moved = false

  const apply = (value: number) => {
    progress = Math.max(0, Math.min(1, value))
    curtain.style.setProperty('--draw', progress.toFixed(3))
  }

  handle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    dragging = true
    pointerId = event.pointerId
    startX = event.clientX
    moved = false
    lastSound = 0
    try { handle.setPointerCapture(pointerId) } catch {}
  }, { signal })

  handle.addEventListener('pointermove', event => {
    if (!dragging || event.pointerId !== pointerId) return
    const deltaX = Math.abs(event.clientX - startX)
    if (deltaX > 8) moved = true
    const span = Math.max(110, curtain.clientWidth * 0.42)
    apply(deltaX / span)
    if (progress - lastSound > 0.25) {
      lastSound = progress
      foley?.('fabric')
    }
    if (progress >= 0.82) {
      dragging = false
      apply(1)
      foley?.('fabric')
      haptic()
      spawnBurst(curtain, event.clientX, event.clientY, 'sparkle')
      onComplete(event.clientX, event.clientY)
    }
  }, { signal })

  const release = (event: PointerEvent) => {
    if (!dragging || event.pointerId !== pointerId) return
    dragging = false
    if (!moved) {
      apply(0)
      return
    }
    const suppressClick = (clickEvent: Event) => {
      clickEvent.stopPropagation()
      clickEvent.preventDefault()
    }
    handle.addEventListener('click', suppressClick, { capture: true, once: true })
    window.setTimeout(() => handle.removeEventListener('click', suppressClick, true), 400)
    if (progress >= 0.42) {
      apply(1)
      foley?.('fabric')
      onComplete(event.clientX, event.clientY)
    } else {
      apply(0)
    }
  }

  handle.addEventListener('pointerup', release, { signal })
  handle.addEventListener('pointercancel', () => { dragging = false; apply(0) }, { signal })
}

export function bindScrubSurface(options: {
  surface: HTMLElement
  targetSelector: string
  toolHtml: string
  burstKind: BurstKind
  foleyKind: FoleyKind
  signal: AbortSignal
  foley?: (kind: FoleyKind) => void
  onHit: (id: string, clientX: number, clientY: number) => void
}) {
  const { surface, targetSelector, toolHtml, burstKind, foleyKind, signal, foley, onHit } = options
  surface.style.touchAction = 'none'
  surface.classList.add('scrub-surface')
  const tool = document.createElement('div')
  tool.className = 'scrub-tool'
  tool.setAttribute('aria-hidden', 'true')
  tool.innerHTML = toolHtml
  surface.append(tool)

  let active = false
  let pointerId = -1
  let lastX = 0
  let lastY = 0
  let lastSoundAt = 0
  const hitSet = new Set<string>()

  const moveTool = (clientX: number, clientY: number, tilt: number) => {
    const rect = surface.getBoundingClientRect()
    tool.style.left = clientX - rect.left + 'px'
    tool.style.top = clientY - rect.top + 'px'
    tool.style.setProperty('--tilt', Math.max(-22, Math.min(22, tilt)) + 'deg')
    tool.classList.add('visible')
  }

  const checkHits = (clientX: number, clientY: number) => {
    const now = performance.now()
    const targets = surface.querySelectorAll<HTMLButtonElement>(targetSelector)
    for (const button of targets) {
      const id = button.dataset.town
      if (!id || button.disabled || hitSet.has(id)) continue
      const box = button.getBoundingClientRect()
      const pad = 12
      if (clientX >= box.left - pad && clientX <= box.right + pad && clientY >= box.top - pad && clientY <= box.bottom + pad) {
        hitSet.add(id)
        foley?.(foleyKind)
        spawnBurst(surface, clientX, clientY, burstKind)
        onHit(id, clientX, clientY)
        return
      }
    }
    if (now - lastSoundAt > 240 && Math.hypot(clientX - lastX, clientY - lastY) > 16) {
      lastSoundAt = now
      foley?.(foleyKind)
    }
  }

  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    active = true
    pointerId = event.pointerId
    lastX = event.clientX
    lastY = event.clientY
    moveTool(event.clientX, event.clientY, 0)
  }, { signal })

  surface.addEventListener('pointermove', event => {
    const tilt = (event.clientX - lastX) * 1.1
    if (event.pointerType === 'mouse' && !active) {
      moveTool(event.clientX, event.clientY, tilt * 0.4)
      lastX = event.clientX
      lastY = event.clientY
      return
    }
    if (!active || event.pointerId !== pointerId) return
    moveTool(event.clientX, event.clientY, tilt)
    checkHits(event.clientX, event.clientY)
    lastX = event.clientX
    lastY = event.clientY
  }, { signal })

  const stop = () => {
    active = false
    pointerId = -1
    tool.classList.remove('visible')
  }
  window.addEventListener('pointerup', stop, { signal })
  window.addEventListener('pointercancel', stop, { signal })
  surface.addEventListener('pointerleave', () => { if (!active) tool.classList.remove('visible') }, { signal })
}

export function bindSwirlBowl(options: {
  bowl: HTMLElement
  spoon: HTMLElement
  signal: AbortSignal
  foley?: (kind: FoleyKind) => void
  onStep: (clientX: number, clientY: number) => void
}) {
  const { bowl, spoon, signal, foley, onStep } = options
  bowl.style.touchAction = 'none'
  let active = false
  let pointerId = -1
  let prevAngle = 0
  let accumulated = 0
  let totalDeg = 0
  let moved = false

  const angleAt = (posX: number, posY: number) => {
    const box = bowl.getBoundingClientRect()
    return Math.atan2(posY - (box.top + box.height / 2), posX - (box.left + box.width / 2))
  }

  bowl.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    active = true
    pointerId = event.pointerId
    prevAngle = angleAt(event.clientX, event.clientY)
    accumulated = 0
    moved = false
    try { bowl.setPointerCapture(pointerId) } catch {}
  }, { signal })

  bowl.addEventListener('pointermove', event => {
    if (!active || event.pointerId !== pointerId) return
    const nextAngle = angleAt(event.clientX, event.clientY)
    let diff = nextAngle - prevAngle
    if (diff > Math.PI) diff -= Math.PI * 2
    if (diff < -Math.PI) diff += Math.PI * 2
    prevAngle = nextAngle
    const abs = Math.abs(diff)
    if (abs > 0.05) moved = true
    accumulated += abs
    totalDeg += (diff * 180) / Math.PI
    spoon.style.rotate = totalDeg.toFixed(1) + 'deg'
    if (accumulated >= 3.6) {
      accumulated = 0
      foley?.('swirl')
      spawnBurst(bowl, event.clientX, event.clientY, 'sparkle')
      onStep(event.clientX, event.clientY)
    }
  }, { signal })

  const release = (event: PointerEvent) => {
    if (!active || event.pointerId !== pointerId) return
    active = false
    if (!moved) return
    const suppressClick = (clickEvent: Event) => {
      clickEvent.stopPropagation()
      clickEvent.preventDefault()
    }
    bowl.addEventListener('click', suppressClick, { capture: true, once: true })
    window.setTimeout(() => bowl.removeEventListener('click', suppressClick, true), 400)
  }

  bowl.addEventListener('pointerup', release, { signal })
  bowl.addEventListener('pointercancel', () => { active = false }, { signal })
}
