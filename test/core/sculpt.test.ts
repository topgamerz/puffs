import { expect, test } from 'vitest'
import { RAYS, blend, cast, facets } from '../../src/core/sculpt.ts'

const QUARTER = RAYS / 4

test('Should cast a ball as a circle', () => {
  for (const radius of cast(blend([[0, 0, 30]], 1))) {
    expect(radius).toBeCloseTo(30, 1)
  }
})

test('Should measure a ball from the middle of the canvas', () => {
  const radii = cast(blend([[10, 0, 30]], 1))

  expect(radii[0]).toBeCloseTo(40, 1)
  expect(radii[QUARTER * 2]).toBeCloseTo(20, 1)
})

test('Should join both ends of a neck with a straight side', () => {
  const radii = cast(blend([[0, 0, 20, 30, 0, 20]], 1))

  expect(radii[0]).toBeCloseTo(50, 1)
  expect(radii[QUARTER]).toBeCloseTo(20, 1)
  expect(radii[QUARTER * 2]).toBeCloseTo(20, 1)
})

test('Should taper a neck without a kink where it leaves the ball', () => {
  const radii = cast(blend([[0, 12, 32, 0, -36, 4]], 1))
  const bends = radii.map((radius, ray) => {
    const before = radii.at(ray - 1)!
    const after = radii[(ray + 1) % RAYS]!

    return Math.abs(before + after - 2 * radius)
  })
  const body = bends.filter((_, ray) => Math.abs(ray - QUARTER * 3) > 3)

  expect(Math.max(...body)).toBeLessThan(0.8)
})

test('Should fill the crease between two balls as they melt', () => {
  const hard = cast(
    blend(
      [
        [-15, 0, 20],
        [15, 0, 20],
      ],
      0.5,
    ),
  )
  const soft = cast(
    blend(
      [
        [-15, 0, 20],
        [15, 0, 20],
      ],
      6,
    ),
  )

  expect(soft[QUARTER]).toBeGreaterThan(hard[QUARTER]! + 1)
})

test('Should repeat itself on every side of a polygon', () => {
  const radii = cast(facets(6, 30, 2))
  const lap = RAYS / 6

  for (let ray = 0; ray < RAYS; ray++) {
    expect(radii[ray]).toBeCloseTo(radii[(ray + lap) % RAYS]!, 1)
  }

  expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(1)
})
