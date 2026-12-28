import { expect, test } from 'vitest'
import type { CustomShape } from '../../src/core/define-shape.ts'
import { defineShape } from '../../src/core/define-shape.ts'
import { TAU } from '../../src/core/geometry.ts'
import type { Mold } from '../../src/core/mold.ts'
import { RAYS } from '../../src/core/sculpt.ts'
import { randomShape } from '../helpers.ts'

const MOUSE = [
  [0, 8, 28],
  [-26, -20, 17],
  [26, -20, 17],
] as const

const reachAt = ({ radii }: Mold, x: number, y: number): number => {
  const ray = Math.round((Math.atan2(y, x) / TAU) * RAYS + RAYS) % RAYS

  return radii[ray]!
}

const differenceBetween = (one: Mold, other: Mold): number => {
  return Math.max(
    ...one.radii.map((radius, ray) => Math.abs(radius - other.radii[ray]!)),
  )
}

test('Should grow where the balls are', () => {
  const mouse = defineShape({ parts: MOUSE })

  expect(reachAt(mouse, 1, -1)).toBeGreaterThan(reachAt(mouse, 0, -1) + 5)
  expect(reachAt(mouse, -1, -1)).toBeCloseTo(reachAt(mouse, 1, -1), 1)
})

test('Should not mind where the balls are or how big', () => {
  const near = defineShape({ parts: MOUSE })
  const far = defineShape({
    parts: MOUSE.map(([x, y, radius]) => {
      return [x * 7 + 900, y * 7 - 300, radius * 7]
    }),
  })

  expect(differenceBetween(near, far)).toBeLessThan(0.05)
})

test('Should make a circle out of a single ball, wherever it is', () => {
  const { radii, size, face } = defineShape({ parts: [[70, -40, 3]] })

  for (const radius of radii) expect(radius).toBeCloseTo(size, 1)

  expect(size).toBeCloseTo(40, 1)
  expect(face).toEqual([0, 0])
})

test('Should reach for the balls that touch nothing', () => {
  const lonely = defineShape({
    parts: [
      [0, 0, 20],
      [300, 0, 10],
    ],
  })

  expect(reachAt(lonely, 1, 0)).toBeGreaterThan(reachAt(lonely, 0, 1) * 4)
  expect(Math.min(...lonely.radii)).toBeGreaterThan(3)
})

test('Should bring in both ends of a neck', () => {
  const dumbbell = defineShape({
    parts: [
      [0, 0, 30],
      [-60, -30, 12, 60, -30, 12],
    ],
  })

  expect(reachAt(dumbbell, 2, -1)).toBeGreaterThan(reachAt(dumbbell, 0, 1) + 9)
  expect(reachAt(dumbbell, -2, -1)).toBeCloseTo(reachAt(dumbbell, 2, -1), 1)
})

test('Should melt more the softer it is', () => {
  const [hard, soft] = [1, 12].map((softness) => {
    return defineShape({ parts: MOUSE, softness })
  })

  expect(reachAt(soft!, 0, -1) / soft!.size).toBeGreaterThan(
    reachAt(hard!, 0, -1) / hard!.size,
  )
})

test('Should ignore the parts that are nothing', () => {
  const nothing = [
    [90, 0, 0],
    [0, 90, -8],
    [Number.NaN, 0, 9],
    [0, 0, 9, Infinity, 0, 9],
  ] as const

  expect(defineShape({ parts: [...MOUSE, ...nothing] })).toEqual(
    defineShape({ parts: MOUSE }),
  )
})

test('Should be a ball when there is nothing to work with', () => {
  expect(defineShape({ parts: [] })).toEqual(
    defineShape({ parts: [[0, 0, 1]] }),
  )
})

test.each([0, -4, Number.NaN, Infinity])(
  'Should put up with a softness of %d',
  (softness) => {
    const { radii } = defineShape({ parts: MOUSE, softness })

    expect(Math.min(...radii)).toBeGreaterThan(10)
    expect(Math.max(...radii)).toBeLessThan(70)
  },
)

test('Should find room for the eyes in any handful of balls', () => {
  const shapes: CustomShape[] = Array.from({ length: 400 }, (_, index) => {
    return randomShape(index)
  })

  for (const shape of shapes) {
    const mold = defineShape(shape)
    const [x, y] = mold.face

    expect(mold.radii.every(Number.isFinite)).toBe(true)
    expect(Math.min(...mold.radii)).toBeGreaterThan(3)
    expect(Math.hypot(x, y)).toBeLessThan(reachAt(mold, x, y))
    expect(mold.room).toBeGreaterThan(5)
  }
})
