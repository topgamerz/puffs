import { expect, test } from 'vitest'
import { CATALOG, COLORS } from '../src/index.ts'

test('Should list every value of every option', () => {
  expect(CATALOG.state).toHaveLength(25)
  expect(CATALOG.badge).toEqual([
    'none',
    'dot',
    'question',
    'exclamation',
    'warning',
    'error',
    'success',
    'info',
  ])
  expect(CATALOG.badgeCorner).toEqual([
    'top-right',
    'bottom-right',
    'bottom-left',
    'top-left',
  ])
  expect(CATALOG.gesture).toHaveLength(9)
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
