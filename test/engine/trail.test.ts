import { expect, test } from 'vitest'
import { follow, settle } from '../../src/engine/trail.ts'
import type { Pose } from '../../src/motion/pose.ts'
import { REST } from '../../src/motion/pose.ts'
import { SWING } from '../../src/render/fur.ts'

const ROOM = 20
const RATE = 60

/** Where the tips of the hair are, frame by frame, as a body moves. */
const trailOf = (
  poseAt: (seconds: number) => Partial<Pose>,
  rate = RATE,
): (readonly [number, number])[] => {
  let trail = settle({ ...REST, ...poseAt(0) }, ROOM)

  return Array.from({ length: rate * 3 }, (_, frame) => {
    const pose = { ...REST, ...poseAt((frame + 1) / rate) }

    trail = follow(trail, pose, ROOM, 1 / rate)

    return trail.lag
  })
}

const push = (seconds: number): number => Math.min(seconds * 60, 6)

test('Should not move while the body does not', () => {
  const lags = trailOf(() => ({ x: 9, yaw: 0.4 }))

  expect(lags.every(([x, y]) => x === 0 && y === 0)).toBe(true)
})

test('Should stay behind, swing past the body and come to rest', () => {
  const across = trailOf((seconds) => ({ x: push(seconds) })).map(([x]) => x)

  expect(Math.min(...across)).toBeLessThan(-1)
  expect(Math.max(...across)).toBeGreaterThan(0.2)
  expect(across.at(-1)).toBeCloseTo(0, 3)
})

test('Should trail below a body that jumps, and only there', () => {
  const lags = trailOf((seconds) => ({ y: -push(seconds) }))

  expect(Math.max(...lags.map(([, y]) => y))).toBeGreaterThan(1)
  expect(lags.every(([x]) => x === 0)).toBe(true)
})

test('Should be pulled by a face that turns', () => {
  const lags = trailOf((seconds) => ({ yaw: Math.min(seconds * 6, 0.6) }))

  expect(Math.min(...lags.map(([x]) => x))).toBeLessThan(-0.5)
})

test('Should never come off, however hard it is pulled', () => {
  const lags = trailOf((seconds) => ({ x: seconds * 900, y: -seconds * 900 }))
  const farthest = Math.max(...lags.flat().map(Math.abs))

  expect(farthest).toBe(SWING)
})

test('Should swing alike on a slow screen and on a fast one', () => {
  const farthest = [30, 60, 120].map((rate) => {
    const lags = trailOf((seconds) => ({ x: push(seconds) }), rate)

    return Math.min(...lags.map(([x]) => x))
  })

  expect(Math.max(...farthest) - Math.min(...farthest)).toBeLessThan(0.5)
})
