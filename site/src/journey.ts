import { deferFrame } from '../../src/engine/stage.ts'
import type { Impact, Support } from './impact.ts'
import { impact } from './impact.ts'

interface Perch {
  readonly support?: Support
  readonly x: number
  readonly y: number
  readonly size: number
  readonly tilt: number
}

interface Stop extends Perch {
  at: number
  readonly glide?: number
}

interface Pose extends Perch {
  readonly squash: number
}

const REBOUND = 480
const SWIPE_GAP = 64
/** Milliseconds that a frame needs to have left to do one more thing. */
const SPARE = 4
const TALL = /[A-Z0-9bdfhijklt]/
const HEADINGS =
  'main h2, .picker, #states .gesture-heading strong, .ways h3, .good dt'
const SPOTS = [0, 0.28, 0.13, 0, 0.34, 0.06, 0.18, 0]

const words = (
  title: Element,
  end: boolean,
  index: number,
  text = title.firstChild!,
): Perch => {
  const range = document.createRange()
  range.selectNodeContents(text)
  const first = range.getClientRects()[0]!
  const em = parseFloat(getComputedStyle(title).fontSize)
  const size = Math.max(35, em * 0.93) * (end ? 0.85 : 1)
  const fraction =
    first.width < 120 ? 0 : SPOTS[(index + (end ? 3 : 0)) % SPOTS.length]!
  const inset = Math.max(size * 0.33, first.width * fraction)
  const aim = end ? first.right - inset : first.left + inset
  const letters = text.textContent!
  let top = first.top + first.height / 2 - em * 0.16
  let x = aim
  let nearest = Infinity
  let letter = 0

  for (let i = 0; i < letters.length; i++) {
    if (!/[\p{L}\d]/u.test(letters[i]!)) continue

    range.setStart(text, i)
    range.setEnd(text, i + 1)
    const rect = range.getBoundingClientRect()
    if (rect.top > first.top + 2) break

    const mid = rect.left + rect.width / 2
    const distance = Math.abs(mid - aim)
    const high = TALL.test(letters[i]!)
    const score =
      high && distance < size * 0.41 ? distance - size * 0.24 : distance
    if (score < nearest) {
      nearest = score
      x = mid
      letter = i
    }
    if (distance < size * 0.41 && high) {
      top = first.top + first.height / 2 - em * 0.34
    }
  }

  range.setStart(text, letter)
  range.setEnd(text, letter + 1)
  return {
    support: range,
    x,
    y: scrollY + top - size * 0.4,
    size,
    tilt: (end ? 1 : -1) * (index % 3 === 0 ? 15 : 7),
  }
}

const restingPlaces = (second: boolean, drift: number): Perch[] => {
  const lead = document.querySelector('.lead')!
  const far = lead.querySelector('.frameworks a:last-child')!
  const perch = words(lead, second, 0)
  const farBox = far.getBoundingClientRect()
  const stops: Perch[] = [{ ...perch, y: perch.y + drift }]

  if (second && farBox.top - lead.getBoundingClientRect().top < 10) {
    const last = words(far, true, 0, far.lastChild!)
    stops[0] = { ...last, y: last.y + drift }
  }
  const headings = [...document.querySelectorAll<HTMLElement>(HEADINGS)]
  for (let i = 0; i < headings.length; i++) {
    const left = headings[i]!
    const right = headings[i + 1]
    if (left.matches('.picker')) {
      const box = left.getBoundingClientRect()
      const size = Math.min(56, innerWidth * 0.12)
      stops.push({
        support: left,
        x: box.left + box.width * (second ? 0.37 : 0.75),
        y: scrollY + box.top + 12 - size * 0.22,
        size,
        tilt: second ? 6 : -14,
      })
      continue
    }
    const pair =
      right &&
      Math.abs(
        left.getBoundingClientRect().top - right.getBoundingClientRect().top,
      ) < 2
    const reverse = stops.length % 4 >= 2
    const end = second !== reverse
    stops.push(words(pair && end ? right : left, end, stops.length))
    if (pair) i++
  }
  const back = document.querySelector('.back > span:not(.bot)')!
  stops.push(words(back, second, 0))
  return stops
}

const route = (
  places: readonly Perch[],
  start: number,
  second: boolean,
  last: number,
): Stop[] => {
  const h = innerHeight
  const width = document.documentElement.clientWidth || innerWidth
  const offset = second ? 0.065 : 0
  const stops: Stop[] = []
  let previous: Perch | undefined
  for (const place of places) {
    let at = start + h * (0.015 + offset)
    if (previous) {
      if (previous.y > last - h * 0.2 && place !== places.at(-1)) continue
      at =
        previous.y -
        Math.min(h * 0.135, previous.size) +
        Math.min(previous.size * 0.4, h * offset)
      if (place.y - previous.y > h * 0.91) {
        const size = Math.min(52, width * 0.102)
        const edge = size * 0.1
        const next = place.y - h * (0.82 - offset)
        const y = previous.y + h * (second ? 0.48 : 0.61)
        stops.push({
          x: second ? width - edge : edge,
          y,
          glide: Math.max(0, next + h * (0.24 - offset) - y) / (next - at),
          size,
          tilt: second ? -32 : 25,
          at,
        })
        at = next
      }
    }
    stops.push({ ...place, at })
    previous = place
  }
  let limit = last - (second ? 32 : 64)
  for (const stop of stops.reverse()) {
    stop.at = Math.min(limit, stop.at)
    limit = stop.at - Math.min(92, h * 0.14)
  }
  return stops
}

const tween = (a: number, b: number, t: number): number => a + (b - a) * t

const jump = (from: Perch, to: Perch, t: number, pressure: number): Pose => {
  const arc = 4 * t * (1 - t)
  const tilt =
    Math.sign(to.x - from.x) * Math.min(36, Math.abs(to.x - from.x) * 0.14)
  const fall = from.y < to.y ? t * t : 1 - (1 - t) ** 2
  return {
    x: tween(from.x, to.x, t * (1.52 - 0.52 * t)),
    y:
      tween(from.y, to.y, fall) -
      arc * Math.min(to.size, 48) +
      pressure * to.size * (pressure < 0 ? 0.75 : 0.34),
    tilt: tween(from.tilt, to.tilt, t) + tilt * arc,
    size: tween(from.size, to.size, t),
    squash: pressure * 0.23 - arc * 0.07,
  }
}

const leave = (node: HTMLButtonElement, second: boolean) => {
  let home: Perch
  let stops: Stop[]
  let current: Pose
  let destination: Perch
  let from: Perch
  let began = 0
  let duration = 0
  let lastScroll = scrollY
  let contact: Impact | undefined

  const lift = (): void => {
    contact?.clear()
    contact = undefined
  }

  const measure = (drift: number, start: number, last: number): void => {
    lift()
    const parent = node.offsetParent!.getBoundingClientRect()
    home = {
      support: node.parentElement!.querySelector<SVGElement>(
        second ? '.type-t' : '.type-b',
      )!,
      x: parent.left + node.offsetLeft,
      y: scrollY + parent.top + node.offsetTop + drift,
      size: node.offsetWidth,
      tilt: 0,
    }
    stops = route(restingPlaces(second, drift), start, second, last)
  }

  const reset = (): void => {
    lift()
    node.inert = false
    node.style.removeProperty('translate')
    node.style.removeProperty('scale')
    node.style.removeProperty('rotate')
  }

  const move = (
    now: number,
    snap: boolean,
    top: number,
    bottom: boolean,
  ): boolean => {
    const stop = bottom ? stops[0] : stops.find((point) => top >= point.at)
    const point = stop ?? home
    const target = stop?.glide
      ? { ...stop, y: stop.y + (top - stop.at) * stop.glide }
      : point
    const shifted = top - lastScroll
    lastScroll = top
    if (snap || point !== destination) {
      lift()
      destination = point
      from = snap ? target : { ...current, y: current.y + shifted }
      began = now
      duration =
        snap || Math.abs(shifted) > innerHeight * 1.5
          ? 0
          : Math.min(
              585,
              290 + Math.hypot(target.x - from.x, target.y - from.y) * 0.3,
            )
    } else if (!duration && !stop?.glide) return false
    else from = { ...from, y: from.y + shifted }
    const elapsed = now - began
    const time = duration ? Math.min(1, elapsed / duration) : 1
    const age = duration ? Math.max(0, elapsed - duration) / REBOUND : 1
    const finished = age >= 1
    const pressure = finished
      ? 0
      : Math.sin(4 * Math.PI * age) * (1 - age) ** 2 * 1.28
    current = jump(from, target, time, pressure)

    if (finished) {
      duration = 0
      lift()
    } else if (age > 0 && target.support) {
      contact ??= impact(target.support, target.x)
      contact.bend(pressure)
    }
    if (finished && target === home) {
      if (node.inert) reset()
      return false
    }

    if (!node.inert) node.inert = true
    const { x, y, size, tilt, squash } = current
    const scale = size / home.size
    node.style.translate = `calc(-50% + ${x - home.x}px) calc(-50% + ${y - home.y}px)`
    node.style.scale = `${scale * (1 + squash * 0.72)} ${scale * (1 - squash)}`
    node.style.rotate = `${tilt}deg`
    return !finished
  }

  return { measure, move, reset }
}

/**
 * What the browser skips has no styles until it shows up, and a fast swipe
 * uncovers a lot at once. To tell where a bot is, it has to work them out, so
 * each bot is asked in turn while there is nothing else to do.
 */
const prepare = (): (() => void) => {
  // Safari does not say when it has time to spare.
  if (typeof requestIdleCallback !== 'function') return () => undefined

  const bots = document.querySelectorAll('.bot').values()
  const ask = (deadline: IdleDeadline): void => {
    for (const bot of bots) {
      bot.getBoundingClientRect()

      if (deadline.timeRemaining() < SPARE) {
        request = requestIdleCallback(ask)

        return
      }
    }
  }
  let request = requestIdleCallback(ask)

  return () => cancelIdleCallback(request)
}

export const travel = (): (() => void) => {
  const touch = matchMedia('(pointer: coarse)')
  const header = document.querySelector('.hero')!
  const cover = document.querySelector('.cover')!
  const cast = ['.kitten', '.cap'].map((name, index) =>
    leave(header.querySelector<HTMLButtonElement>(name)!, Boolean(index)),
  )
  let frame = 0
  let measured = 0
  let relax: (() => void) | undefined
  let resized = true
  let height = 0
  let width = innerWidth
  let previous = scrollY

  const update = (time: number): void => {
    frame = 0
    if (resized) {
      const bottom = header.getBoundingClientRect().bottom
      const box = cover.getBoundingClientRect()
      const start =
        bottom + scrollY - box.height - parseFloat(getComputedStyle(cover).top)
      height = document.body.offsetHeight
      width = innerWidth
      const last = height - innerHeight
      for (const bot of cast) bot.measure(bottom - box.bottom, start, last)

      // Let the browser remember each gallery's size before skipping it.
      measured ||= requestAnimationFrame(() => {
        document.documentElement.setAttribute('data-measured', '')
        relax = prepare()
      })
    }
    const top = scrollY
    const atEnd = top >= height - innerHeight - 1
    let flying = false
    for (const bot of cast)
      if (bot.move(time, resized, top, atEnd)) flying = true
    resized = false
    if (flying) frame = requestAnimationFrame(update)
  }
  const schedule = (): void => {
    if (!frame) frame = requestAnimationFrame(update)
  }
  const scroll = (): void => {
    const top = scrollY
    if (touch.matches && Math.abs(top - previous) >= 5) deferFrame(SWIPE_GAP)
    previous = top
    schedule()
  }
  const forget = (): void => {
    cancelAnimationFrame(measured)
    relax?.()
    measured = 0
    document.documentElement.removeAttribute('data-measured')
  }
  const resize = (): void => {
    resized = true
    schedule()
  }
  const reflow = (): void => {
    forget()
    resize()
  }
  const viewportResize = (): void => {
    /** Mobile browser chrome changes the viewport height during a swipe.
     * The observer below already catches actual changes to section sizes. */
    if (!touch.matches || width !== innerWidth) reflow()
    else schedule()
  }

  const observer = new ResizeObserver(resize)
  for (const block of document.querySelectorAll(
    '.hero, .cover, main > section, footer',
  ))
    observer.observe(block)
  window.addEventListener('scroll', scroll, { passive: true })
  window.addEventListener('resize', viewportResize)
  document.fonts?.addEventListener('loadingdone', reflow)
  schedule()

  return () => {
    observer.disconnect()
    window.removeEventListener('scroll', scroll)
    window.removeEventListener('resize', viewportResize)
    document.fonts?.removeEventListener('loadingdone', reflow)
    cancelAnimationFrame(frame)
    forget()
    for (const bot of cast) bot.reset()
  }
}
