import { CATALOG } from 'botijo'
import { expect, test } from 'vitest'
import { CROWD } from '../../site/src/crowd.ts'

/** Both ends of a row are only for big screens. */
const seats = CROWD.flatMap((row) => row.slice(1, -1))

test('Should have every shape, colour and pair of eyes on any screen', () => {
  expect(new Set(seats.map(([shape]) => shape))).toEqual(new Set(CATALOG.shape))
  expect(new Set(seats.map(([, color]) => color))).toEqual(
    new Set(CATALOG.color),
  )
  expect(new Set(seats.map(([, , eyes]) => eyes))).toEqual(
    new Set(CATALOG.eyes),
  )
})

test('Should not repeat a bot', () => {
  const names = CROWD.flat().map(([shape, color]) => shape + color)

  expect(new Set(names).size).toBe(names.length)
})

test('Should let only one of them sleep, in the middle', () => {
  const asleep = CROWD.flatMap((row) => {
    return row.flatMap((fan, index) => {
      return fan[3] === 'sleeping' ? [index / (row.length - 1)] : []
    })
  })

  expect(asleep).toEqual([0.5])
})
