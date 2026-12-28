import { expect, test } from 'vitest'
import { TAU } from '../../src/core/geometry.ts'
import type { Point } from '../../src/core/types.ts'
import { startOf } from '../../src/film/start.ts'
import type { Outline } from '../../src/render/eyes.ts'

const COUNT = 24
const STEP = TAU / COUNT

/** A body with as many bumps as asked for, all of them alike or not. */
const body = (turn: number, bumps: number, uneven = 0): Outline => {
  return Array.from({ length: COUNT }, (_, index): Point => {
    const angle = index * STEP
    const radius = 40 + Math.cos(angle * bumps) * 6 + Math.cos(angle) * uneven

    return [
      50 + Math.cos(angle + turn) * radius,
      50 + Math.sin(angle + turn) * radius,
    ]
  })
}

test('Should find where a body starts after rolling to another side', () => {
  expect(startOf(body(TAU / 4, 4), body(0, 4))).toBe(18)
  expect(startOf(body(TAU / 3 + 0.05, 3), body(0, 3))).toBe(16)
})

test('Should let a wheel turn without anybody noticing', () => {
  expect(startOf(body(STEP * 5, 0), body(0, 0))).toBe(19)
})

test('Should leave the points of a body that only tilts in their place', () => {
  expect(startOf(body(STEP * 2, 2, 8), body(0, 2, 8))).toBe(0)
  expect(startOf(body(TAU / 4, 4, 8), body(0, 4, 8))).toBe(0)
})

test('Should not mind that a body is squashed or somewhere else', () => {
  const squashed = body(TAU / 4, 4).map(([x, y]): Point => [x * 1.2, y - 20])

  expect(startOf(squashed, body(0, 4))).toBe(18)
})
