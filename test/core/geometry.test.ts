import { expect, test } from 'vitest'
import { blob, clamp, isSound, lerp, round } from '../../src/core/geometry.ts'

test('Should keep numbers short and inside their limits', () => {
  expect(round(1.23456)).toBe(1.23)
  expect(clamp(5, 0, 1)).toBe(1)
  expect(clamp(-5, 0, 1)).toBe(0)
  expect(clamp(0.5, 0, 1)).toBe(0.5)
  expect(lerp(10, 20, 0.25)).toBe(12.5)
})

test('Should tell the numbers that can be drawn', () => {
  expect([0, -12.5, 4000].every(isSound)).toBe(true)
  expect([Number.NaN, Infinity, 1e12, '1', null, undefined].some(isSound)).toBe(
    false,
  )
})

test('Should draw a closed curve through the middle of every side', () => {
  const path = blob([
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ])

  expect(path).toBe('M0 5Q0 0 5 0T10 5T5 10T0 5Z')
})
