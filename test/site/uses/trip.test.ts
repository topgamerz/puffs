import { expect, test } from 'vitest'
import type { Trip } from '../../../site/src/uses/trip.ts'
import {
  advance,
  AT_HOME,
  turnsAcross,
  weightOf,
} from '../../../site/src/uses/trip.ts'

const travel = (from: Trip): readonly Trip[] => {
  const trips = [from]

  while (trips.at(-1)!.stage !== 'sent') trips.push(advance(trips.at(-1)!, 0.1))

  return trips
}

test('Should arrive in a few seconds, at an uneven pace', () => {
  const trips = travel({ ...AT_HOME, stage: 'sending' })
  const steps = trips.slice(1).map(({ progress }, index) => {
    return progress - trips[index]!.progress
  })

  expect(trips.length).toBeGreaterThan(30)
  expect(trips.length).toBeLessThan(80)
  expect(Math.min(...steps)).toBeGreaterThan(0)
  expect(Math.max(...steps)).toBeGreaterThan(2 * Math.min(...steps))
  expect(trips.at(-1)!.progress).toBe(1)
})

test('Should stay where it is once it has arrived', () => {
  const arrived: Trip = { ...AT_HOME, stage: 'sent', progress: 1 }

  expect(advance(arrived, 0.1)).toEqual(arrived)
})

test('Should turn once for every time its outline fits in the way', () => {
  const across = turnsAcross(1200, 100)

  expect(across).toBeGreaterThan(1100 / (Math.PI * 100))
  expect(across).toBeLessThan(1100 / (Math.PI * 60))
  expect(turnsAcross(100, 100)).toBe(0)
})

test('Should tell how much has left, and only the total before and after', () => {
  const half: Trip = { ...AT_HOME, bytes: 3_400_000, progress: 0.5 }

  expect(weightOf({ ...half, stage: 'ready' })).toBe('3.4 MB')
  expect(weightOf({ ...half, stage: 'sending' })).toBe('1.7 of 3.4 MB')
  expect(weightOf({ ...half, stage: 'cut' })).toBe('1.7 of 3.4 MB')
  expect(weightOf({ ...half, stage: 'sent' })).toBe('3.4 MB')
})

test('Should weigh small and big files in their own units', () => {
  const weights = [0, 1200, 999_000, 2_000_000, 5_300_000_000].map((bytes) => {
    return weightOf({ ...AT_HOME, bytes })
  })

  expect(weights).toEqual(['0.0 KB', '1.2 KB', '999.0 KB', '2.0 MB', '5.3 GB'])
})
