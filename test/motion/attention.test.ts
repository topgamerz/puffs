import { expect, test } from 'vitest'
import { attend, attentionOf, leapOf } from '../../src/motion/attention.ts'
import { REST } from '../../src/motion/pose.ts'

const lookingBy = (across: number, down: number): readonly number[] => {
  return attentionOf(80, across, down)!
}

test('Should look ahead at whatever is right in front', () => {
  expect(lookingBy(0, 0)).toEqual([0, 0])
})

test('Should turn more the farther it is, and never more than all', () => {
  const near = lookingBy(30, 0)[0]!
  const far = lookingBy(300, 0)[0]!

  expect(near).toBeGreaterThan(0)
  expect(far).toBeGreaterThan(near)
  expect(lookingBy(1e6, 0)[0]).toBeLessThanOrEqual(1)
  expect(lookingBy(-300, 0)[0]).toBe(-far)
})

test.each([
  [900, 150],
  [900, -300],
  [-1200, 200],
  [60, 20],
])('Should point straight at something %s across and %s down', (x, y) => {
  const [turn, nod] = lookingBy(x, y)

  expect(Math.atan2(nod!, turn!)).toBeCloseTo(Math.atan2(y, x), 6)
})

test('Should turn as much at any size, for something as many sizes away', () => {
  const small = attentionOf(100, 120, -30)
  const large = attentionOf(300, 360, -90)

  expect(small![0]).toBeCloseTo(large![0], 6)
  expect(small![1]).toBeCloseTo(large![1], 6)
})

test.each([
  [Number.NaN, 0],
  [0, Number.NaN],
  [Infinity, 0],
  [0, -Infinity],
  [Infinity, Number.NaN],
])('Should pay no attention to what is nowhere: %s, %s', (across, down) => {
  expect(attentionOf(80, across, down)).toBeUndefined()
})

test('Should have a leap ahead only until the eyes arrive', () => {
  const pose = { ...REST }
  const before = leapOf(pose, [1, 0.5])

  attend(pose, [1, 0.5])

  expect(before).toBeGreaterThan(0.5)
  expect(leapOf(pose, [1, 0.5])).toBeCloseTo(0, 6)
})

test('Should lean after the eyes, wherever these are now', () => {
  const eyes = { ...REST, yaw: -0.5, pitch: 0.4 }
  const pose = { ...REST }

  attend(pose, [1, 0], eyes)

  expect(pose.yaw).toBeGreaterThan(0)
  expect(pose.tilt).toBeLessThan(0)
  expect(pose.x).toBeLessThan(0)
  expect(pose.squash).toBeLessThan(REST.squash)
})
