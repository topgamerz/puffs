import { clamp } from '../core/geometry.ts'

export interface Player {
  readonly measure: () => void
  /** Moves it, and says how much of that is yet to be seen: 1 is enough. */
  readonly step: (seconds: number) => number
  readonly draw: () => void
  shift?: number
}

export interface Performer extends Player {
  readonly element: Element
  readonly reveal: (visible: boolean, width?: number) => void
  readonly refresh: () => void
}

export const LONGEST_FRAME = 0.05
/** Milliseconds of each frame that there are to draw bots. */
const BUDGET = 4
const CROWD = 48
/** Who is on the screen, or about to be. Ten looks a second are enough. */
const SIGHT = { rootMargin: '64px', delay: 100 }
const REDUCED = '(prefers-reduced-motion: reduce)'

const cast = new Map<Element, Performer>()
const moving = new Map<Player, number>()

let request = 0
let shift = 0
let observer: IntersectionObserver | undefined
let media: MediaQueryList | undefined

export const pointer = { x: 0, y: 0, active: false }

/** Give neighbours opposite turns, without slowing down the rest of the page. */
export const takeTurns = (elements: readonly Element[]): void => {
  for (const [index, element] of elements.entries()) {
    const performer = cast.get(element)
    if (performer) performer.shift = index % 2
  }
}

const onShift = (): Player[] => {
  const performers: Player[] = []
  const crowded = moving.size > CROWD
  let index = 0
  shift = 1 - shift

  for (const player of moving.keys()) {
    const turn = player.shift ?? (crowded ? index++ % 2 : shift)
    if (turn === shift) performers.push(player)
  }

  return performers
}

const tick = (now: number): void => {
  const performers = onShift()
  const due: (readonly [change: number, performer: Player])[] = []

  request = requestAnimationFrame(tick)

  for (const performer of performers) performer.measure()

  for (const performer of performers) {
    const last = moving.get(performer)

    if (last === undefined) continue

    moving.set(performer, now)
    const frames = performer.shift === undefined ? 1 : 2
    const seconds = clamp((now - last) / 1000, 0, LONGEST_FRAME * frames)
    const change = performer.step(seconds)

    if (change >= 1) due.push([change, performer])
  }

  const deadline = performance.now() + BUDGET

  // Whoever does not fit in this frame has changed more by the next one.
  for (const [, performer] of due.sort(([a], [b]) => b - a)) {
    performer.draw()

    if (performance.now() > deadline) return
  }
}

/** Keep the current poses until the gap between scroll events has passed. */
export const deferFrame = (delay = 0): void => {
  if (!request) return

  const until = performance.now() + delay
  const resume = (now: number): void => {
    request = requestAnimationFrame(now < until ? resume : tick)
  }

  cancelAnimationFrame(request)
  request = requestAnimationFrame(resume)
}

export const isMoving = (performer: Player): boolean => {
  return moving.has(performer)
}

export const wake = (performer: Player): void => {
  if (!moving.has(performer)) moving.set(performer, performance.now())

  request ||= requestAnimationFrame(tick)
}

export const rest = (performer: Player): void => {
  if (!moving.delete(performer) || moving.size) return

  cancelAnimationFrame(request)
  request = 0
}

const handleIntersection: IntersectionObserverCallback = (entries) => {
  for (const { target, isIntersecting, boundingClientRect } of entries) {
    cast.get(target)?.reveal(isIntersecting, boundingClientRect.width)
  }
}

const handlePointer = (event: PointerEvent): void => {
  pointer.x = event.clientX
  pointer.y = event.clientY
  pointer.active = event.pointerType !== 'touch' || event.buttons > 0
}

const handlePointerOut = (event: PointerEvent): void => {
  if (!event.relatedTarget) pointer.active = false
}

const handleMotionPreference = (): void => {
  for (const performer of cast.values()) performer.refresh()
}

export const prefersStillness = (): boolean => Boolean(media?.matches)

const open = (): void => {
  observer =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(handleIntersection, SIGHT)
      : undefined
  media = typeof matchMedia === 'function' ? matchMedia(REDUCED) : undefined
  media?.addEventListener('change', handleMotionPreference)
  addEventListener('pointermove', handlePointer, { passive: true })
  document.addEventListener('pointerout', handlePointerOut)
}

const close = (): void => {
  observer?.disconnect()
  media?.removeEventListener('change', handleMotionPreference)
  removeEventListener('pointermove', handlePointer)
  document.removeEventListener('pointerout', handlePointerOut)
  pointer.active = false
}

export const enter = (performer: Performer): void => {
  if (!cast.size) open()

  cast.set(performer.element, performer)

  if (observer) observer.observe(performer.element)
  else performer.reveal(true)
}

export const leave = (performer: Performer): void => {
  rest(performer)
  observer?.unobserve(performer.element)
  cast.delete(performer.element)

  if (!cast.size) close()
}
