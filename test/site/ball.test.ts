import { expect, test } from 'vitest'
import type { Ball, Court } from '../../site/src/ball.ts'
import { fly, landingOf, serve, toss } from '../../site/src/ball.ts'

const FRAME = 1 / 60
const COURT: Court = { width: 1200, floor: 300, radius: 40 }

const ballAt = (x: number, y: number): Ball => {
  return { x, y, speedX: 0, speedY: 0, angle: 0 }
}

/** Every place it goes through until it is on the heads. */
const flightOf = (ball: Ball): Ball[] => {
  const path = [{ ...ball }]

  while (!fly(ball, COURT, FRAME) && path.length < 1000) path.push({ ...ball })

  return path
}

const topOf = (path: readonly Ball[]): number => {
  return Math.min(...path.map(({ y }) => y))
}

test.each([0, 0.5, 1])(
  'Should come down where it is served, below the ceiling (luck %s)',
  (luck) => {
    const ball = ballAt(200, 300)

    serve(ball, COURT, 950, luck)

    const top = topOf(flightOf(ball))

    expect(Math.abs(ball.x - 950)).toBeLessThan(20)
    expect(top).toBeGreaterThan(30)
    expect(top).toBeLessThan(150)
  },
)

test('Should be served from anywhere, also from below the heads', () => {
  const low = ballAt(300, 700)
  const high = ballAt(300, -200)

  serve(low, COURT, 900, 0.5)
  serve(high, COURT, 900, 0.5)

  expect(topOf(flightOf(low))).toBeLessThan(100)
  expect(topOf(flightOf(high))).toBe(-200)
  expect(Math.abs(low.x - 900)).toBeLessThan(20)
  expect(Math.abs(high.x - 900)).toBeLessThan(20)
})

test('Should bounce off the sides and never leave', () => {
  const ball = ballAt(1100, 100)

  toss(ball, 9000, -300)

  const path = flightOf(ball)

  expect(Math.max(...path.map(({ x }) => x))).toBe(1160)
  expect(Math.max(...path.map(({ speedX }) => speedX))).toBe(2600)
  expect(path.some(({ speedX }) => speedX < 0)).toBe(true)
})

test('Should always come back from a throw to the sky', () => {
  const ball = ballAt(600, 100)

  toss(ball, 0, -90000)

  const path = flightOf(ball)

  expect(topOf(path)).toBeLessThan(-500)
  expect(path.length * FRAME).toBeLessThan(3)
})

test('Should roll the way it goes', () => {
  const right = ballAt(300, 100)
  const left = ballAt(900, 100)

  toss(right, 200, 0)
  toss(left, -200, 0)
  flightOf(right)
  flightOf(left)

  expect(right.angle).toBeGreaterThan(0)
  expect(left.angle).toBeCloseTo(-right.angle, 6)
})

test('Should know when it lands', () => {
  const ball = ballAt(300, 100)

  toss(ball, 100, -700)

  const expected = landingOf(ball, COURT)

  expect(flightOf(ball).length * FRAME).toBeCloseTo(expected, 1)
  expect(landingOf(ballAt(0, 900), COURT)).toBe(0)
})
