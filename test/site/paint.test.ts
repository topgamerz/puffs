// @vitest-environment node
import { expect, test } from 'vitest'
import { paintOf, tintOf } from '../../site/src/paint.ts'
import { COLORS } from '../../src/core/colors.ts'
import type { Color } from '../../src/core/colors.ts'

test('Should tell the colour a bot was asked for', () => {
  expect(tintOf({ name: 'ada', color: 'sky' })).toBe(COLORS.sky)
  expect(tintOf({ name: 'ada', color: '#f80' })).toBe('#f80')
})

test('Should take the first one of two colours', () => {
  expect(tintOf({ color: ['honey', '#ff5c86'] })).toBe(COLORS.honey)
})

test('Should tell the colour of the name when there is no other', () => {
  expect(Object.values(COLORS)).toContain(paintOf('ada'))
  expect(tintOf({ name: 'ada' })).toBe(paintOf('ada'))
  expect(tintOf({ name: 'ada', color: 'red; }' as Color })).toBe(paintOf('ada'))
  expect(tintOf({})).toBe(paintOf(''))
})
