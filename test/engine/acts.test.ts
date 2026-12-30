import { expect, test } from 'vitest'
import type { Act } from '../../src/engine/acts.ts'
import { gleamOf, ongoing, perform, turnsOf } from '../../src/engine/acts.ts'
import type { Gesture, GestureSpec } from '../../src/motion/gestures.ts'
import { GESTURES, SHINE } from '../../src/motion/gestures.ts'
import type { Pose } from '../../src/motion/pose.ts'
import { REST } from '../../src/motion/pose.ts'

const start = (gesture: Gesture, second: number): Act => {
  return { spec: GESTURES[gesture], start: second }
}

const startNow = (spec: GestureSpec): Act => ({ spec, start: 0 })

const lean = (pose: Pose, elapsed: number): void => {
  pose.tilt = elapsed * 10
}

test('Should drop gestures once they are over', () => {
  const acts = [start('nod', 0), start('spin', 0.6)]

  expect(ongoing(acts, 0.1)).toHaveLength(2)
  expect(ongoing(acts, 1.2)).toEqual([start('spin', 0.6)])
  expect(ongoing(acts, 9)).toHaveLength(0)
})

test('Should add up gestures that happen at once', () => {
  const pose = { ...REST }

  perform([start('wink', 0), start('shake', 0)], 0.06, pose)

  expect(pose.wink).toBe(1)
  expect(pose.x).toBeGreaterThan(1)
})

test('Should add tracks to whatever the bot is doing', () => {
  const pose = { ...REST, x: 3, puff: 0.8 }
  const grow = { seconds: 1, track: { puff: [1, 1.2, 1] } }
  const step = { seconds: 2, track: { x: [0, 10] } }

  perform([grow, grow, step].map(startNow), 0.5, pose)

  expect(pose.puff).toBeCloseTo(1.2)
  expect(pose.x).toBeGreaterThan(3)
  expect(pose.x).toBeLessThan(8)
})

test('Should let a gesture change the pose by itself', () => {
  const pose = { ...REST }

  perform([startNow({ seconds: 1, motion: lean })], 0.5, pose)

  expect(pose.tilt).toBe(5)
})

test('Should count the turns that have been completed', () => {
  const acts = [start('spin', 0), start('flip', 0)]

  expect(turnsOf(acts, 0, 'spins')).toBe(0)
  expect(turnsOf(acts, GESTURES.spin.seconds / 2, 'spins')).toBeCloseTo(0.5)
  expect(turnsOf(acts, 5, 'spins')).toBe(1)
  expect(turnsOf(acts, 5, 'flips')).toBe(1)
})

test('Should only take whole turns, to end up facing the front', () => {
  const restless = startNow({ seconds: 1, spins: 1.7, flips: Number.NaN })

  expect(turnsOf([restless], 1, 'spins')).toBe(1)
  expect(turnsOf([restless], 1, 'flips')).toBe(0)
})

test('Should track the sweep of light', () => {
  const acts = [start('nod', 0), { spec: SHINE, start: 1 }]

  expect(gleamOf([], 1)).toBe(0)
  expect(gleamOf(acts, 1)).toBe(0)
  expect(gleamOf(acts, 1 + SHINE.seconds / 4)).toBeCloseTo(0.25)
  expect(gleamOf(acts, 9)).toBe(1)
})
