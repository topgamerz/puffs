import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { TAU } from '../../src/core/geometry.ts'
import { moldOf } from '../../src/core/shapes.ts'
import type { Point } from '../../src/core/types.ts'
import {
  COAT,
  coatOf,
  evenly,
  fabricOf,
  shifted,
} from '../../src/render/fur.ts'
import { numbersOf } from '../helpers.ts'

const AHEAD: Point = [0, 0]
const SIDE: Point = [7, 0]
/** Where the points of an edge begin to go down, left and up. */
const [BOTTOM, LEFT, TOP] = [18, 36, 54]
/** How far the long hair of a tuft reaches to each side. */
const SPREAD = 4.6

const edgeOf = (radii: readonly number[]): Point[] => {
  return radii.map((radius, ray): Point => {
    const angle = (ray / radii.length) * TAU

    return [Math.cos(angle) * radius, Math.sin(angle) * radius]
  })
}

const stretch = ([x, y]: Point): Point => [x * 1.2 + y * 0.1, y * 0.8]

const gapsOf = (points: readonly Point[]): number[] => {
  return points.map(([x, y], index) => {
    const [toX, toY] = points[(index + 1) % points.length]!

    return Math.hypot(toX - x, toY - y)
  })
}

test.each(CATALOG.shape)('Should leave no bald spots around a %s', (shape) => {
  const { radii } = moldOf(shape)
  const edge = edgeOf(radii)

  for (const shift of [AHEAD, SIDE]) {
    const tufts = evenly(edge, radii, shift)

    expect(tufts).toHaveLength(edge.length)
    expect(Math.max(...gapsOf(tufts))).toBeLessThan(SPREAD * 2)
  }
})

test('Should not grow hair in rows', () => {
  const { radii } = moldOf('circle')
  const gaps = gapsOf(evenly(edgeOf(radii), radii, AHEAD))

  expect(Math.max(...gaps)).toBeGreaterThan(Math.min(...gaps) * 2)
})

test('Should run along the edge as on a ball that turns', () => {
  const { radii } = moldOf('circle')
  const edge = edgeOf(radii)
  const before = evenly(edge, radii, AHEAD)
  const after = evenly(edge, radii, SIDE)
  const wayOf = (tuft: number): Point => {
    const [x, y] = before[tuft]!
    const [toX, toY] = after[tuft]!

    return [toX - x, toY - y]
  }

  expect(wayOf(TOP)[0]).toBeGreaterThan(6)
  expect(wayOf(BOTTOM)[0]).toBeGreaterThan(6)
  expect(Math.hypot(...wayOf(LEFT))).toBeLessThan(1)
  expect(Math.hypot(...wayOf(0))).toBeLessThan(1)
})

test('Should keep every tuft in its place while the body stretches', () => {
  const { radii } = moldOf('bunny')
  const edge = edgeOf(radii)
  const strays = evenly(edge.map(stretch), radii, SIDE).map(([x, y], index) => {
    const [toX, toY] = stretch(evenly(edge, radii, SIDE)[index]!)

    return Math.hypot(x - toX, y - toY)
  })

  expect(Math.max(...strays)).toBeLessThan(1e-9)
})

test.each([
  ['any', false, 5500],
  ['a small', true, 2700],
] as const)(
  'Should comb a coat that covers %s body, in whole numbers',
  (_, small, most) => {
    const coat = coatOf(small)
    const roots = [...coat.matchAll(/M(-?\d+ ?-?\d+)/g)].map(([, root]) => {
      const [x, y] = numbersOf(root!) as [number, number]

      return Math.hypot(x, y) * COAT[0]!.scale
    })

    expect(coat).toMatch(/^[-Ml\d ]+$/)
    expect(coat.length).toBeLessThan(most)
    expect(Math.max(...roots)).toBeGreaterThan(52)
    expect(coatOf(small)).toBe(coat)
  },
)

test('Should cut fabric with room for the longest hair, in steps', () => {
  const square: Point[] = [
    [4, 0],
    [96, 0],
    [96, 90],
    [4, 90],
  ]
  const fabric = { x: -10, y: -10, width: 120, height: 110 }

  expect(fabricOf(square)).toEqual(fabric)
  expect(fabricOf(square.map(([x, y]) => [x + 1, y - 1]))).toEqual(fabric)
  expect(fabricOf(square.map(([x, y]) => [x, y + 9]))).toEqual({
    ...fabric,
    y: 0,
  })
})

test('Should move every point of an edge straight out of it', () => {
  const square: Point[] = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ]
  const [corner] = shifted(square, () => Math.SQRT2)

  expect(corner![0]).toBeCloseTo(-1)
  expect(corner![1]).toBeCloseTo(-1)
  // A body can shrink until all of its points are in the same place.
  expect(shifted([[5, 5]], () => 3)).toEqual([[5, 5]])
})
