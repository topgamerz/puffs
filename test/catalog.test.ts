import { expect, test } from 'vitest'
import { CATALOG, COLORS } from '../src/index.ts'

test('Should list every value of every option', () => {
  expect(CATALOG.state).toHaveLength(24)
  expect(CATALOG.gesture).toHaveLength(20)
  expect(CATALOG.shape).toHaveLength(18)
  expect(CATALOG.color).toHaveLength(16)
  expect(CATALOG.eyes).toHaveLength(6)
  expect(CATALOG.finish).toEqual([
    'gloss',
    'matte',
    'pearl',
    'glass',
    'flat',
    'line',
    'plush',
    'crochet',
    'fuzz',
  ])
})

test('Should list the colours that can be looked up', () => {
  expect(CATALOG.color).toEqual(Object.keys(COLORS))
})
