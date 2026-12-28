import { expect, test } from 'vitest'
import { hash, pick, unit } from '../../src/core/hash.ts'

const names = Array.from({ length: 4000 }, (_, index) => `name-${index}`)

test('Should give the same number for the same text', () => {
  expect(hash('ada')).toBe(hash('ada'))
  expect(hash('ada')).not.toBe(hash('Ada'))
})

test('Should spread units evenly between 0 and 1', () => {
  const units = names.map((name) => unit(name, 'shape'))
  const mean = units.reduce((sum, value) => sum + value, 0) / units.length

  expect(Math.min(...units)).toBeGreaterThanOrEqual(0)
  expect(Math.max(...units)).toBeLessThan(1)
  expect(mean).toBeCloseTo(0.5, 1)
})

test('Should draw each key from its own stream', () => {
  expect(unit('ada', 'shape')).not.toBe(unit('ada', 'color'))
})

test('Should pick options in proportion to their weights', () => {
  const picks = names.map((name) => pick(name, 'part', { often: 3, rarely: 1 }))
  const share = picks.filter((option) => option === 'often').length

  expect(share / names.length).toBeCloseTo(0.75, 1)
})

test('Should only move the names that land on a new option', () => {
  const before = names.map((name) => pick(name, 'part', { a: 1, b: 1 }))
  const after = names.map((name) => pick(name, 'part', { a: 1, b: 1, c: 1 }))
  const moved = after.filter((option, index) => option !== before[index])

  expect(moved.length).toBeGreaterThan(0)
  expect(new Set(moved)).toEqual(new Set(['c']))
})
