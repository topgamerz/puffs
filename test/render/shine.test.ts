import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { defineShape } from '../../src/core/define-shape.ts'
import type { Mold } from '../../src/core/mold.ts'
import { RAYS } from '../../src/core/sculpt.ts'
import { moldOf } from '../../src/core/shapes.ts'
import type { Pose } from '../../src/motion/pose.ts'
import { REST } from '../../src/motion/pose.ts'
import type { Body } from '../../src/render/body.ts'
import { bodyOf } from '../../src/render/body.ts'
import { soften, spotOf, streakOf } from '../../src/render/shine.ts'
import { INTACT } from '../../src/still.ts'
import type { Spot } from '../helpers.ts'
import { boxOf, depthOf, frameOf, randomShape, spotsOf } from '../helpers.ts'

const bodyFor = (mold: Mold, pose: Partial<Pose> = {}): Body => {
  return bodyOf(mold, { ...REST, ...pose }, 0, INTACT)
}

const reachesOf = ({ outline, middle }: Body): number[] => {
  return outline.map(([x, y]) => Math.hypot(x - middle[0], y - middle[1]))
}

/** The most that the edge comes or goes from one ray to the next. */
const steepestOf = (body: Body): number => {
  const reaches = reachesOf(body)

  return Math.max(
    ...reaches.map((reach, ray) => {
      const next = reaches[(ray + 1) % RAYS]!

      return Math.max(reach / next, next / reach)
    }),
  )
}

test.each(CATALOG.shape)('Should reflect the light on %s', (shape) => {
  const body = bodyFor(moldOf(shape))
  const box = boxOf(body.outline)
  const streak = boxOf(streakOf(body))
  const [x, y] = spotOf(body)

  expect(streak.x).toBeLessThan(box.x)
  expect(streak.y).toBeLessThan(box.y)
  expect(streak.left).toBeGreaterThan(box.left)
  expect(streak.top).toBeGreaterThan(box.top)
  expect(x).toBeGreaterThan(box.left)
  expect(y).toBeLessThan(box.bottom)
})

test('Should keep the light in its place while the body turns', () => {
  const hexagon = moldOf('hexagon')
  const still = boxOf(streakOf(bodyFor(hexagon)))
  const turned = boxOf(streakOf(bodyFor(hexagon, { tilt: 90 })))

  expect(turned.x).toBeCloseTo(still.x, -1)
  expect(turned.y).toBeCloseTo(still.y, -1)
})

test('Should not follow the edge up and down an ear', () => {
  const bunny = bodyFor(moldOf('bunny'))

  expect(steepestOf(bunny)).toBeGreaterThan(1.1)
  expect(steepestOf(soften(bunny))).toBeLessThan(1.07)
})

test('Should leave a round body as it is', () => {
  const circle = bodyFor(moldOf('circle'))

  for (const [ray, [x, y]] of soften(circle).outline.entries()) {
    expect(x).toBeCloseTo(circle.outline[ray]![0], 1)
    expect(y).toBeCloseTo(circle.outline[ray]![1], 1)
  }
})

test('Should have nothing to reflect on a body of no size', () => {
  const body = soften(bodyFor(moldOf('star'), { puff: 0 }))
  const { width, height } = boxOf(body.outline)

  expect(width).toBeCloseTo(0)
  expect(height).toBeCloseTo(0)
})

test('Should keep the reflections inside of any body', () => {
  for (let seed = 0; seed < 200; seed++) {
    const shape = defineShape(randomShape(seed))
    const { skin, streak, spot } = frameOf({ shape })
    const outline = spotsOf(String(skin!.d))
    const lights: Spot[] = [
      ...spotsOf(String(streak!.d)),
      [Number(spot!.cx), Number(spot!.cy)],
    ]
    const depths = lights.map((light) => depthOf(outline, light))

    expect(Math.min(...depths)).toBeGreaterThan(-0.5)
  }
})
