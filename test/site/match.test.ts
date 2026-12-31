import type { BotijoElement, Spot } from 'botijo'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Match } from '../../site/src/match.ts'
import {
  hold,
  matchOf,
  nudge,
  pause,
  play,
  point,
  release,
  resize,
  scroll,
  spotOf,
  strike,
} from '../../site/src/match.ts'
import { deferFrame } from '../../src/engine/stage.ts'
import { frames } from '../helpers.ts'

const COURT = new DOMRect(0, 300, 1000, 400)
const SEATS = [100, 300, 500, 700, 900]
const SIZE = 100
const matches: Match[] = []

const read = vi.fn<(bounds: DOMRect) => DOMRect>((bounds) => bounds)

const elementAt = (bounds: DOMRect): HTMLElement => {
  const element = document.createElement('div')

  element.getBoundingClientRect = () => read(bounds)
  Object.defineProperty(element, 'offsetWidth', { value: bounds.width })

  return element
}

const fanAt = (seat: number): BotijoElement => {
  const bounds = new DOMRect(seat - SIZE / 2, 700, SIZE, SIZE)

  return Object.assign(elementAt(bounds) as unknown as BotijoElement, {
    lookAt: vi.fn<BotijoElement['lookAt']>(),
    play: vi.fn<BotijoElement['play']>(),
  })
}

/** Five heads under a court of 1000 by 400, and one more that is hidden. */
const setUp = () => {
  const field = elementAt(COURT)
  const ball = elementAt(new DOMRect(0, 0, 80, 80))
  const hidden = fanAt(0)
  const heads = [hidden, ...SEATS.map(fanAt)]
  const back = fanAt(500)
  const onSpot = vi.fn<(spot: Spot) => void>()

  hidden.getBoundingClientRect = () => new DOMRect()

  const match = matchOf({ field, ball, heads, crowd: [...heads, back], onSpot })
  matches.push(match)

  return { match, field, ball, heads, back, onSpot }
}

const hopsOf = (heads: readonly BotijoElement[]): number[] => {
  return heads.map((head) => vi.mocked(head.play).mock.calls.length)
}

/** Every place of the ball, frame by frame. */
const pathOf = (match: Match, count: number): Spot[] => {
  return Array.from({ length: count }, () => {
    frames(1)

    return spotOf(match)
  })
}

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  vi.useFakeTimers({
    toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
  })
})

afterEach(() => {
  for (const match of matches.splice(0)) pause(match)
  vi.useRealTimers()
})

test('Should start on a head, with everybody looking at it', () => {
  const { match, ball, heads, back, onSpot } = setUp()

  expect(spotOf(match)).toEqual({ x: 700, y: 670 })
  expect(ball.style.transform).toContain('translate(660px, 330px)')
  expect(onSpot).toHaveBeenLastCalledWith({ x: 700, y: 670 })
  expect(back.lookAt).toHaveBeenLastCalledWith(ball)
  expect(heads[1]!.lookAt).toHaveBeenLastCalledWith(ball)
})

test('Should only direct spectators in the court, including after a resize', () => {
  const { match, heads, field } = setUp()
  const button = document.createElement('button')
  const hidden = heads[0]!
  const last = heads.at(-1)!
  const visible = heads[1]!
  vi.mocked(last.lookAt).mockClear()

  field.getBoundingClientRect = () => new DOMRect(0, 300, 390, 400)
  resize(match)
  play(match)
  frames(5)
  point(match, button)

  expect(hidden.lookAt).not.toHaveBeenCalled()
  expect(last.lookAt).not.toHaveBeenCalled()
  expect(visible.lookAt).toHaveBeenLastCalledWith(button)

  field.getBoundingClientRect = () => COURT
  resize(match)
  expect(last.lookAt).toHaveBeenCalledExactlyOnceWith(button)
  point(match)
  frames(1)
  expect(last.lookAt).toHaveBeenLastCalledWith(spotOf(match))
})

test('Should go from side to side, from head to head', () => {
  const { match, heads } = setUp()

  play(match)

  const path = pathOf(match, 600)
  const sides = path.map(({ x }) => x < 500)
  const turns = sides.filter((side, index) => side !== sides[index + 1])

  expect(turns.length).toBeGreaterThan(5)
  expect(Math.min(...path.map(({ y }) => y))).toBeGreaterThan(300)
  expect(Math.max(...path.map(({ y }) => y))).toBeLessThan(720)
  expect(hopsOf(heads)[0]).toBe(0)
  expect(hopsOf(heads)[3]).toBe(0)
  expect(hopsOf(heads).reduce((sum, hops) => sum + hops)).toBeGreaterThan(5)
})

test('Should have the bot under the ball jump before it arrives', () => {
  const { match, heads } = setUp()

  play(match)
  hold(match, { x: 110, y: 400 })
  frames(1)
  release(match)
  pathOf(match, 20)

  expect(hopsOf(heads)).toEqual([0, 0, 0, 0, 0, 0])

  const path = pathOf(match, 13)

  expect(hopsOf(heads)).toEqual([0, 1, 0, 0, 0, 0])
  expect(path.at(-1)!.y).toBeLessThan(670)
})

test('Should tell where the ball is on every frame without reading', () => {
  const { match, back } = setUp()

  play(match)
  frames(3)
  read.mockClear()
  vi.mocked(back.lookAt).mockClear()

  const path = pathOf(match, 30)

  expect(vi.mocked(back.lookAt).mock.calls).toEqual(path.map((spot) => [spot]))
  expect(read).not.toHaveBeenCalled()
})

test('Should write the numbers some times a second, not on every frame', () => {
  const { match, onSpot } = setUp()

  play(match)
  onSpot.mockClear()
  frames(60)

  expect(onSpot.mock.calls.length).toBeGreaterThan(10)
  expect(onSpot.mock.calls.length).toBeLessThan(25)
})

test('Should have everybody look at something else, and then at the ball', () => {
  const { match, heads, back, onSpot } = setUp()
  const button = document.createElement('button')

  play(match)
  point(match, button)
  onSpot.mockClear()
  frames(30)

  expect(vi.mocked(back.lookAt).mock.lastCall).toEqual([button])
  expect(onSpot).not.toHaveBeenCalled()

  point(match, null)
  frames(30)

  expect(vi.mocked(heads[2]!.lookAt).mock.lastCall).toEqual([null])

  point(match)
  frames(1)

  expect(vi.mocked(back.lookAt).mock.lastCall).toEqual([spotOf(match)])
})

test('Should stay in the hand while the page scrolls', () => {
  const { match, field, ball } = setUp()

  play(match)
  hold(match, { x: 200, y: 500 })
  frames(30)

  expect(spotOf(match)).toEqual({ x: 200, y: 500 })
  expect(ball.style.transform).toContain('translate(160px, 160px)')

  field.getBoundingClientRect = () => new DOMRect(0, 100, 1000, 400)
  scroll(match)
  frames(1)

  expect(spotOf(match)).toEqual({ x: 200, y: 500 })
  expect(ball.style.transform).toContain('translate(160px, 360px)')
})

test('Should move with the page while it flies', () => {
  const { match, field, onSpot } = setUp()
  const { x, y } = spotOf(match)

  field.getBoundingClientRect = () => new DOMRect(0, 100, 1000, 400)
  scroll(match)

  expect(onSpot).toHaveBeenLastCalledWith({ x, y: y - 200 })
})

test('Should defer the ball with the crowd and measure once after a swipe', () => {
  const { match, onSpot } = setUp()
  play(match)
  frames(4)
  const before = spotOf(match)
  read.mockClear()
  onSpot.mockClear()

  for (let i = 0; i < 12; i++) {
    scroll(match)
    deferFrame(64)
    frames(3)
  }

  expect(spotOf(match)).toEqual(before)
  expect(read).not.toHaveBeenCalled()
  expect(onSpot).not.toHaveBeenCalled()
  frames(5)
  expect(read).toHaveBeenCalledOnce()
  expect(spotOf(match)).not.toEqual(before)
  expect(onSpot).toHaveBeenCalled()
})

test('Should leave the hand at its speed', () => {
  const { match } = setUp()

  play(match)
  hold(match, { x: 500, y: 500 })
  frames(1)
  release(match, 600, -900)

  const path = pathOf(match, 30)

  expect(path[0]!.x).toBeCloseTo(509.6, 1)
  expect(path[0]!.y).toBeLessThan(490)
  expect(path[29]!.x).toBeCloseTo(788, 1)
  expect(Math.min(...path.map(({ y }) => y))).toBeLessThan(300)
})

test('Should slow down for whoever is about to take it', () => {
  const { match } = setUp()
  const other = setUp()

  for (const { match: each } of [{ match }, other]) {
    play(each)
    hold(each, { x: 500, y: 400 })
    frames(1)
    release(each, 600, 0)
  }

  match.tempts = true
  frames(20)

  const slow = spotOf(match).x - 500
  const usual = spotOf(other.match).x - 500

  expect(slow).toBeLessThan(usual * 0.6)

  release(match, 600, 0)
  frames(1)

  expect(spotOf(match).x - 500 - slow).toBeCloseTo(10, 0)
})

test('Should wait in the air when moved by steps, always on the court', () => {
  const { match } = setUp()

  play(match)
  nudge(match, -200, -100)
  frames(60)

  expect(spotOf(match)).toEqual({ x: 500, y: 570 })

  nudge(match, -9000, -9000)

  expect(spotOf(match)).toEqual({ x: 40, y: 300 })

  nudge(match, 9000, 9000)

  expect(spotOf(match)).toEqual({ x: 960, y: 670 })
})

test('Should be sent to the other side', () => {
  const { match } = setUp()

  play(match)
  nudge(match, 0, -100)
  strike(match)

  const path = pathOf(match, 40)

  expect(path[0]!.y).toBeLessThan(570)
  expect(path[39]!.x).toBeLessThan(500)
})

test('Should move at once when nothing moves by itself', () => {
  const { match, ball, back, onSpot } = setUp()

  hold(match, { x: 200, y: 400 })

  expect(ball.style.transform).toContain('translate(160px, 60px)')
  expect(back.lookAt).toHaveBeenLastCalledWith(ball)
  expect(onSpot).toHaveBeenLastCalledWith({ x: 200, y: 400 })

  release(match, 900, 900)
  frames(30)

  expect(spotOf(match)).toEqual({ x: 200, y: 400 })

  strike(match)

  expect([700, 900]).toContain(Math.round(spotOf(match).x))
  expect(spotOf(match).y).toBe(670)
  expect(back.lookAt).toHaveBeenLastCalledWith(ball)
})

test('Should look at the ball itself once it stops, not at a spot', () => {
  const { match, ball, back } = setUp()

  play(match)
  frames(3)
  expect(back.lookAt).toHaveBeenLastCalledWith(spotOf(match))

  pause(match)
  expect(back.lookAt).toHaveBeenLastCalledWith(ball)
})

test('Should stay where it is while paused', () => {
  const { match } = setUp()

  play(match)
  play(match)
  frames(20)
  pause(match)

  const spot = spotOf(match)

  frames(20)

  expect(spotOf(match)).toEqual(spot)

  play(match)
  frames(20)

  expect(spotOf(match)).not.toEqual(spot)
})

test('Should keep its place when the page changes size', () => {
  const { match, field, onSpot } = setUp()

  field.getBoundingClientRect = () => new DOMRect(0, 260, 500, 235)
  resize(match)

  expect(onSpot).toHaveBeenLastCalledWith({ x: 350, y: 465 })
})

test('Should play alone', () => {
  const head = fanAt(500)
  const match = matchOf({
    field: elementAt(COURT),
    ball: elementAt(new DOMRect(0, 0, 80, 80)),
    heads: [head],
    crowd: [head],
    onSpot: vi.fn<(spot: Spot) => void>(),
  })

  expect(spotOf(match)).toEqual({ x: 500, y: 670 })

  strike(match)

  expect(spotOf(match).x).toBeCloseTo(250, 6)

  strike(match)

  expect(spotOf(match).x).toBeCloseTo(750, 6)
})
