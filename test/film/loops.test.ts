import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { routineOf } from '../../src/film/loops.ts'
import type { State } from '../../src/motion/states.ts'

test('Should have a length for every state', () => {
  const lengths = CATALOG.state.map((state) => routineOf(state).seconds)

  expect(Math.min(...lengths)).toBeGreaterThan(0)
  expect(Math.max(...lengths)).toBeLessThan(10)
})

test('Should rest in a state nobody knows', () => {
  expect(routineOf(undefined)).toEqual(routineOf('idle'))
  expect(routineOf('toString' as State)).toEqual(routineOf('idle'))
})

test('Should repeat what a state only does when it begins', () => {
  expect(routineOf('success').state).toHaveProperty('every')
  expect(routineOf('surprised').state).toHaveProperty('every')
})

test('Should last what a custom state takes to repeat itself', () => {
  const lengths = [
    routineOf({ every: ['hop', 3.5] }).seconds,
    routineOf({ every: ['hop', 0.1] }).seconds,
    routineOf({ every: ['hop', 500] }).seconds,
    routineOf({}).seconds,
  ]

  expect(lengths).toEqual([3.5, 2, 12, 6])
})
