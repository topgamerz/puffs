import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { TAU } from '../../src/core/geometry.ts'
import type { Mold } from '../../src/core/mold.ts'
import { RAYS } from '../../src/core/sculpt.ts'
import { moldOf } from '../../src/core/shapes.ts'
import type { Spot } from '../helpers.ts'
import { boxOf } from '../helpers.ts'

const edgeOf = ({ radii, shift }: Mold): Spot[] => {
  return radii.map((radius, ray) => {
    const angle = (ray / RAYS) * TAU

    return [
      Math.cos(angle) * radius + shift[0],
      Math.sin(angle) * radius + shift[1],
    ]
  })
}

test.each(CATALOG.shape)('Should center %s on the canvas', (shape) => {
  const { x, y, width, height } = boxOf(edgeOf(moldOf(shape)))

  expect(x).toBeCloseTo(0)
  expect(y).toBeCloseTo(0)
  expect(width).toBeLessThanOrEqual(92.01)
  expect(height).toBeLessThanOrEqual(92.01)
  expect(Math.max(width, height)).toBeGreaterThan(72)
})

test.each(CATALOG.shape)('Should leave room for a face on %s', (shape) => {
  const { radii, face, room } = moldOf(shape)
  const farthest = Math.max(...radii)

  expect(Math.hypot(...face)).toBeLessThan(farthest)
  expect(room).toBeGreaterThan(22)
})

test.each(CATALOG.shape)('Should roll %s into itself', (shape) => {
  const { radii, sides } = moldOf(shape)
  const lap = RAYS / sides

  if (!Number.isInteger(lap)) return

  for (let ray = 0; ray < RAYS; ray++) {
    expect(radii[ray]).toBeCloseTo(radii[(ray + lap) % RAYS]!, 1)
  }
})

test('Should give every shape a similar weight', () => {
  const sizes = CATALOG.shape.map((shape) => moldOf(shape).size)

  expect(Math.max(...sizes) / Math.min(...sizes)).toBeLessThan(1.3)
})

test('Should cast every shape only once', () => {
  expect(moldOf('circle')).toBe(moldOf('circle'))
})
