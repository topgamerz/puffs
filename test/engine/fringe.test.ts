import { expect, test } from 'vitest'
import { blob } from '../../src/core/geometry.ts'
import { castOf } from '../../src/core/matrix.ts'
import type { Point } from '../../src/core/types.ts'
import type { Fringe } from '../../src/engine/fringe.ts'
import { fringeOf } from '../../src/engine/fringe.ts'
import type { Tuft } from '../../src/render/fur.ts'
import { turned } from '../../src/render/fur.ts'
import { numbersOf } from '../helpers.ts'

/** It goes around clockwise, as all bodies do. */
const SQUARE: readonly Point[] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
]

/** A single hair that stands on end. */
const hair: Tuft = (angle) => `l${turned([0, -30], angle).join(' ')}`
const THIN = { hair }
const THICK = { hair: (angle: number) => `${hair(angle)}z` }

const START = fringeOf(undefined, SQUARE, THIN)

const partsOf = ({ frame }: Fringe) => {
  return {
    path: String(frame.hair!.d),
    skin: String(frame.skin!.d),
    transform: String(frame.cut!.transform),
  }
}

/** Where each hair ends up growing. */
const rootsOf = (fringe: Fringe): Point[] => {
  const { path, transform } = partsOf(fringe)
  const [a, b, c, d, right, down] = transform.startsWith('matrix')
    ? (numbersOf(transform) as [number, number, number, number, number, number])
    : ([1, 0, 0, 1, 0, 0] as const)

  return [...path.matchAll(/M(\S+) ([-\d.]+)/g)].map((root): Point => {
    const [x, y] = [Number(root[1]) / 10, Number(root[2]) / 10]

    return [a * x + c * y + right, b * x + d * y + down]
  })
}

const halfwayOf = (edge: readonly Point[]): Point[] => {
  return edge.map(([x, y], index): Point => {
    const [toX, toY] = edge[(index + 1) % edge.length]!

    return [(x + toX) / 2, (y + toY) / 2]
  })
}

const strayOf = (from: readonly Point[], to: readonly Point[]): number => {
  return Math.max(
    ...from.map(([x, y], index) => {
      return Math.hypot(to[index]![0] - x, to[index]![1] - y)
    }),
  )
}

test('Should grow hair all around an edge, out of each side', () => {
  expect(partsOf(START)).toEqual({
    path: 'M50 0l0 -30M100 50l30 0M50 100l0 30M0 50l-30 0',
    skin: blob(SQUARE),
    transform: 'scale(1)',
  })
})

test.each([
  ['goes away', ([x, y]: Point): Point => [x + 30, y - 7]],
  ['stretches', ([x, y]: Point): Point => [x * 1.3, y * 0.8]],
  ['turns', ([x, y]: Point): Point => [x * 0.8 - y * 0.6, x * 0.6 + y * 0.8]],
  ['bends a bit', ([x, y]: Point): Point => [x + 0.1 * Math.sin(y), y]],
])('Should only take the edge along when a body %s', (_, move) => {
  const edge = SQUARE.map(move)
  const next = fringeOf(START, edge, THIN)
  const { transform, ...drawn } = partsOf(next)

  expect(partsOf(START)).toMatchObject(drawn)
  expect(transform).toMatch(/^matrix\(.+\)$/)
  expect(strayOf(rootsOf(next), halfwayOf(edge))).toBeLessThan(0.15)
})

test('Should grow the hair again when a body changes its shape', () => {
  const edge: readonly Point[] = [[-2, -2], ...SQUARE.slice(1)]
  const next = fringeOf(START, edge, THIN)

  expect(partsOf(next).path).not.toBe(partsOf(START).path)
  expect(partsOf(next)).toMatchObject({
    skin: blob(edge),
    transform: 'scale(1)',
  })
  expect(strayOf(rootsOf(next), halfwayOf(edge))).toBeLessThan(0.01)
  // From then on, it goes along with the new one.
  expect(partsOf(fringeOf(next, edge, THIN)).path).toBe(partsOf(next).path)
})

test('Should wait for as long as nobody can tell to grow hair again', () => {
  const edge: readonly Point[] = [[-1, -1], ...SQUARE.slice(1)]
  const [patient, strict] = [1, 0.1].map((slack) => {
    return partsOf(fringeOf(START, edge, THIN, slack)).path
  })

  expect(patient).toBe(partsOf(START).path)
  expect(strict).not.toBe(patient)
})

test('Should not mix up two kinds of hair', () => {
  const next = fringeOf(START, SQUARE, THICK)

  expect(partsOf(next).path).toMatch(/z$/)
  expect(partsOf(fringeOf(next, SQUARE, THIN))).toEqual(partsOf(START))
})

test('Should have an outline to go back to', () => {
  const { middle, shape } = castOf(SQUARE)

  expect(middle).toEqual([5, 5])
  expect(shape[0]).toEqual([-5, -5])
})
