import { clamp } from '../core/geometry.ts'

export interface Performer {
  readonly element: Element
  readonly measure: () => void
  readonly step: (seconds: number) => void
  readonly reveal: (visible: boolean) => void
  readonly refresh: () => void
}

const LONGEST_FRAME = 0.05
const CROWD = 48
const MARGIN = '64px'
const REDUCED = '(prefers-reduced-motion: reduce)'

const cast = new Map<Element, Performer>()
const moving = new Map<Performer, number>()

let request = 0
let shift = 0
let observer: IntersectionObserver | undefined
let media: MediaQueryList | undefined

export const pointer = { x: 0, y: 0, active: false }

/** In a crowd half of the bots move in each frame, so none of them stutters. */
const onShift = (): Performer[] => {
  const performers = [...moving.keys()]

  if (performers.length <= CROWD) return performers

  shift = 1 - shift

  return performers.filter((_, index) => index % 2 === shift)
}

const tick = (now: number): void => {
  const performers = onShift()

  request = requestAnimationFrame(tick)

  for (const performer of performers) performer.measure()

  for (const performer of performers) {
    const last = moving.get(performer)

    if (last === undefined) continue

    moving.set(performer, now)
    performer.step(clamp((now - last) / 1000, 0, LONGEST_FRAME))
  }
}

/** Give a fast scroll one frame without repainting the cast. Keep the current poses. */
export const deferFrame = (): void => {
  if (!request) return

  cancelAnimationFrame(request)
  request = requestAnimationFrame(() => {
    request = requestAnimationFrame(tick)
  })
}

export const isMoving = (performer: Performer): boolean => {
  return moving.has(performer)
}

export const wake = (performer: Performer): void => {
  if (!moving.has(performer)) moving.set(performer, performance.now())

  request ||= requestAnimationFrame(tick)
}

export const rest = (performer: Performer): void => {
  moving.delete(performer)

  if (moving.size) return

  cancelAnimationFrame(request)
  request = 0
}

const handleIntersection: IntersectionObserverCallback = (entries) => {
  for (const { target, isIntersecting } of entries) {
    cast.get(target)?.reveal(isIntersecting)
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
      ? new IntersectionObserver(handleIntersection, { rootMargin: MARGIN })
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
