import { expect, test } from 'vitest'
import { short } from '../../src/film/short.ts'

test('Should leave out whatever says nothing', () => {
  expect([0.5, -0.5, 10.5, 3, -0.001].map((value) => short(value))).toEqual([
    '.5',
    '-.5',
    '10.5',
    '3',
    '0',
  ])
})

test('Should keep as many decimals as it is asked for', () => {
  expect(short(1.23456)).toBe('1.23')
  expect(short(1.23456, 3)).toBe('1.235')
  expect(short(1.23456, 0)).toBe('1')
})
