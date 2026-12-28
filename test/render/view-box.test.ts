import { expect, test } from 'vitest'
import { viewBoxFor } from '../../src/render/view-box.ts'

test('Should be the usual box for what fits in it', () => {
  expect(viewBoxFor([])).toBe('0 0 100 100')
  expect(viewBoxFor([0, 4.5, 99, 100])).toBe('0 0 100 100')
})

test('Should make room above for what jumps, and stay in the middle', () => {
  expect(viewBoxFor([50, -12, 50, 90])).toBe('-6 -12 112 112')
})

test('Should make room on the side that needs it', () => {
  expect(viewBoxFor([-8, 50, 60, 50])).toBe('-8 -4 108 108')
  expect(viewBoxFor([-4, 50, 106, 50])).toBe('-4 -5 110 110')
  expect(viewBoxFor([50, 103, 50, 50])).toBe('-1.5 0 103 103')
})

test('Should have a side without decimals', () => {
  expect(viewBoxFor([-7.2, 50, 60, 50])).toBe('-7.6 -4 108 108')
})
