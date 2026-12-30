import { expect, test, vi } from 'vitest'
import { moldOf } from '../../src/core/shapes.ts'
import type { Point } from '../../src/core/types.ts'
import { decalOf, grainOf, placeOf } from '../../src/engine/decal.ts'
import type { Pose } from '../../src/motion/pose.ts'
import { REST } from '../../src/motion/pose.ts'
import { bodyOf } from '../../src/render/body.ts'
import { INTACT } from '../../src/still.ts'
import { createSvg, depthOf, numbersOf, spotsOf } from '../helpers.ts'

const edgeOf = (pose: Partial<Pose> = {}, time = 0): readonly Point[] => {
  const mold = moldOf('bunny')

  return bodyOf(mold, { ...REST, ...pose }, time, INTACT).outline
}

const move = (points: readonly Point[], x: number, y: number): Point[] => {
  return points.map(([left, top]): Point => [left + x, top + y])
}

/** How far the edge the lights were drawn along ends up from another one. */
const strayOf = (
  edge: readonly Point[],
  goal: readonly Point[],
): number | undefined => {
  const place = placeOf(decalOf(edge), goal)

  if (!place) return undefined

  const [a, b, c, d, x, y] = numbersOf(place) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ]
  const gaps = edge.map(([left, top], index) => {
    const [toX, toY] = goal[index]!

    return Math.hypot(
      a * left + c * top + x - toX,
      b * left + d * top + y - toY,
    )
  })

  return Math.max(...gaps)
}

const width = (pixels: number, density = 1): Element => {
  const svg = createSvg()

  vi.stubGlobal('devicePixelRatio', density)
  vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, pixels, pixels),
  )

  return svg
}

test.each([
  ['stays', {}],
  ['breathes', { puff: 1.02, squash: 0.01 }],
  ['leans', { tilt: 1.5 }],
  ['looks aside', { yaw: 0.2 }],
] as const)('Should take its lights along when a body %s', (_, pose) => {
  expect(strayOf(edgeOf(), edgeOf(pose))).toBeLessThan(0.4)
})

test.each([
  ['stretches', { squash: 0.3 }],
  ['turns', { tilt: 20 }],
  ['bends', { sway: 9 }],
  ['trembles', { ripple: 2 }],
] as const)('Should light a body again when it %s', (_, pose) => {
  expect(strayOf(edgeOf(), edgeOf(pose, 1))).toBeUndefined()
})

test('Should light a body again when it is nearer to the light', () => {
  const edge = edgeOf()

  expect(strayOf(edge, move(edge, 0.5, 1))).toBeCloseTo(0, 5)
  expect(strayOf(edge, move(edge, 0, 3))).toBeUndefined()
  // Along the light nothing changes, however far it goes.
  expect(strayOf(edge, move(edge, 9, -5.2))).toBeCloseTo(0, 5)
})

test('Should blur the same number of pixels however large a bot is', () => {
  expect(grainOf(width(180))).toBe(0.5)
  expect(grainOf(width(120, 3))).toBe(0.25)
})

test('Should not blur more pixels than a bot has, nor too few', () => {
  expect(grainOf(width(40))).toBe(1)
  expect(grainOf(width(0))).toBe(1)
  expect(grainOf(width(2000, 2))).toBe(0.125)
})

test('Should draw the lights inside of what grows on an edge', () => {
  const edge = edgeOf()
  const outside = spotsOf(decalOf(edge).path.replace('Z', ''))
  const inside = spotsOf(decalOf(edge, 1.4).path.replace('Z', ''))

  for (const [index, [x, y]] of inside.entries()) {
    const [fromX, fromY] = outside[index]!

    expect(Math.hypot(x - fromX, y - fromY)).toBeCloseTo(1.4, 0)
    expect(depthOf(outside, [x, y])).toBeGreaterThan(0.9)
  }
})
