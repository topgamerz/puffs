import { expect, test } from 'vitest'
import type { Shape } from '../../src/core/shapes.ts'
import { moldOf } from '../../src/core/shapes.ts'
import { formOf, morph } from '../../src/motion/form.ts'
import type { Figure } from '../../src/render/rig.ts'

const FRAME = 1 / 60

const figureOf = (shape: Shape): Figure => ({ ...moldOf(shape), gap: 1 })

test('Should morph one shape into another', () => {
  const form = formOf(figureOf('star'))
  const cloud = figureOf('cloud')
  let took = 0

  while (morph(form, cloud, FRAME)) took++

  expect(form.figure).toBe(cloud)
  expect(took * FRAME).toBeGreaterThan(0.4)
  expect(took * FRAME).toBeLessThan(2)
})

test('Should pass through the shapes in between', () => {
  const star = figureOf('star')
  const circle = figureOf('circle')
  const form = formOf(star)

  for (let frame = 0; frame < 6; frame++) morph(form, circle, FRAME)

  const { radii, size } = form.figure

  expect(radii[0]).not.toBeCloseTo(star.radii[0]!, 0)
  expect(radii[0]).not.toBeCloseTo(circle.radii[0]!, 0)
  expect(size).toBeGreaterThan(Math.min(star.size, circle.size) - 2)
})

test('Should wobble past the new shape, like jelly', () => {
  const circle = figureOf('circle')
  const wide = { ...circle, radii: circle.radii.map((radius) => radius + 5) }
  const form = formOf(circle)
  let farthest = 0

  while (morph(form, wide, FRAME)) {
    farthest = Math.max(farthest, form.figure.radii[0]! - wide.radii[0]!)
  }

  expect(farthest).toBeGreaterThan(0.3)
})

test('Should rest once it has arrived', () => {
  const egg = figureOf('egg')
  const form = formOf(egg)

  expect(morph(form, egg, FRAME)).toBe(false)
  expect(form.figure).toBe(egg)
})
