import { expect, test } from 'vitest'
import { TAU } from '../../src/core/geometry.ts'
import { RAYS } from '../../src/core/sculpt.ts'
import type { Shape } from '../../src/core/shapes.ts'
import { moldOf } from '../../src/core/shapes.ts'
import type { Pose } from '../../src/motion/pose.ts'
import { REST } from '../../src/motion/pose.ts'
import type { Body } from '../../src/render/body.ts'
import { bodyOf } from '../../src/render/body.ts'
import { INTACT } from '../../src/still.ts'
import { boxOf } from '../helpers.ts'

const shapeUp = (shape: Shape, pose: Partial<Pose> = {}): Body => {
  return bodyOf(moldOf(shape), { ...REST, ...pose }, 0, INTACT)
}

const boxFor = (shape: Shape, pose?: Partial<Pose>) => {
  return boxOf(shapeUp(shape, pose).outline)
}

test('Should rest in the middle of the canvas', () => {
  const { x, y } = boxFor('cat')

  expect(x).toBeCloseTo(50)
  expect(y).toBeCloseTo(50)
})

test('Should get wider as it gets shorter, with the feet on the floor', () => {
  const relaxed = boxFor('circle')
  const squashed = boxFor('circle', { squash: 0.2 })

  expect(squashed.width).toBeGreaterThan(relaxed.width + 5)
  expect(squashed.height).toBeLessThan(relaxed.height - 5)
  expect(squashed.bottom).toBeCloseTo(relaxed.bottom)
})

test('Should soften any shape into a circle', () => {
  const { width, height } = boxFor('star', { melt: 1 })

  expect(width).toBeCloseTo(height)
  expect(width / 2).toBeCloseTo(moldOf('star').size)
})

test('Should sink into its lower half', () => {
  const rest = shapeUp('squircle').outline
  const { outline } = shapeUp('squircle', { sag: 1 })
  const { top, bottom } = boxOf(outline)
  const upper = outline.flatMap(([, y], ray) => (y < top + 12 ? [ray] : []))
  const lower = outline.flatMap(([, y], ray) => (y > bottom - 12 ? [ray] : []))
  const growthOf = (rays: number[]): number => {
    const before = boxOf(rays.map((ray) => rest[ray]!)).width
    const after = boxOf(rays.map((ray) => outline[ray]!)).width

    return after / before
  }

  expect(growthOf(upper)).toBeLessThan(0.95)
  expect(growthOf(lower)).toBeGreaterThan(1.1)
})

test('Should look the same after rolling onto its next side', () => {
  const still = shapeUp('star')
  const rolled = shapeUp('star', { roll: TAU / 5 })

  expect(boxOf(rolled.outline).width).toBeCloseTo(boxOf(still.outline).width, 0)
  expect(boxOf(rolled.outline).bottom).toBeCloseTo(
    boxOf(still.outline).bottom,
    0,
  )
  expect(rolled.turn).toBeCloseTo(TAU / 5)
})

test('Should trail behind with the top and not with the bottom', () => {
  const still = shapeUp('circle').outline
  const swayed = shapeUp('circle', { sway: 8 }).outline
  const shifts = still.map(([x], ray) => swayed[ray]![0] - x)

  expect(Math.max(...shifts)).toBeGreaterThan(14)
  expect(Math.min(...shifts)).toBeCloseTo(0, 1)
})

test('Should give way under a finger and bulge elsewhere', () => {
  const dent = { angle: 0, depth: 0.2 }
  const { outline } = bodyOf(moldOf('circle'), { ...REST }, 0, dent)
  const { left, right } = boxOf(outline)
  const rest = boxFor('circle')

  expect(right).toBeLessThan(rest.right - 4)
  expect(left).toBeLessThan(rest.left)
})

test('Should not turn inside out however hard it is shaken', () => {
  const pose = { ...REST, ripple: 90 }
  const dent = { angle: 1, depth: 6 }
  const { outline, middle } = bodyOf(moldOf('star'), pose, 0.4, dent)

  for (const [ray, [x, y]] of outline.entries()) {
    const angle = (ray / RAYS) * TAU
    const [aside, down] = [x - middle[0], y - middle[1]]

    expect(aside * Math.cos(angle) + down * Math.sin(angle)).toBeGreaterThan(0)
  }
})

test('Should ripple over time', () => {
  const mold = moldOf('circle')
  const pose = { ...REST, ripple: 1 }

  expect(bodyOf(mold, pose, 0, INTACT).outline).not.toEqual(
    bodyOf(mold, pose, 0.5, INTACT).outline,
  )
})

test('Should carry the face along as it leans', () => {
  const [stillX, stillY] = shapeUp('circle').carry(0, -20)
  const [x, y] = shapeUp('circle', { tilt: 30 }).carry(0, -20)

  expect(x).toBeGreaterThan(stillX + 8)
  expect(y).toBeGreaterThan(stillY)
})
