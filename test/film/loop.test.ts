import { expect, test } from 'vitest'
import { lerp } from '../../src/core/geometry.ts'
import { closeLoop } from '../../src/film/loop.ts'

test('Should begin where the film ends and catch up little by little', () => {
  const closed = closeLoop([0, 0, 0, 0, 0], [8, 8, 8], lerp)

  expect(closed[0]).toBe(8)
  expect(closed[1]).toBeGreaterThan(0)
  expect(closed[1]).toBeLessThan(8)
  expect(closed.slice(2)).toEqual([0, 0, 0])
})

test('Should leave alone what already is a loop', () => {
  expect(closeLoop([1, 2, 3, 1], [1, 2], lerp)).toEqual([1, 2, 3, 1])
})
