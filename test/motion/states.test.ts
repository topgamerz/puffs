import { expect, test } from 'vitest'
import { isHex } from '../../src/core/color.ts'
import { TAU } from '../../src/core/geometry.ts'
import { traitsOf } from '../../src/core/traits.ts'
import { aim } from '../../src/motion/aim.ts'
import { defineState } from '../../src/motion/define.ts'
import { GESTURES } from '../../src/motion/gestures.ts'
import type { Pose } from '../../src/motion/pose.ts'
import type { Beat, StateSpec } from '../../src/motion/states.ts'
import { STATES } from '../../src/motion/states.ts'

const states = Object.entries(STATES)

const poseAt = (
  spec: StateSpec,
  time: number,
  beat: Partial<Beat> = {},
): Pose => {
  return aim(spec, traitsOf('ada'), {
    time,
    since: time,
    phase: 0.4,
    level: undefined,
    sides: 1,
    ...beat,
  })
}

const rangeOf = (values: readonly number[]): number => {
  return Math.max(...values) - Math.min(...values)
}

const seconds = (total: number): number[] => {
  return Array.from({ length: total * 10 }, (_, index) => index / 10)
}

test.each(states)(
  'Should keep every channel of %s within reason',
  (_, spec) => {
    for (const time of seconds(20)) {
      const pose = poseAt(spec, time)

      for (const value of Object.values(pose)) {
        expect(value).toSatisfy(Number.isFinite)
      }

      expect(Math.abs(pose.tilt)).toBeLessThan(16)
      expect(Math.abs(pose.squash)).toBeLessThan(0.3)
      expect(Math.abs(pose.yaw)).toBeLessThan(0.7)
      expect(pose.puff).toBeLessThan(1.15)
    }
  },
)

test('Should only ask for colours and gestures that exist', () => {
  const specs = Object.values(STATES)
  const tints = specs.flatMap(({ tint }) => tint?.[0] ?? [])
  const gestures = specs
    .flatMap(({ enter, every }) => [enter, every?.[0]])
    .filter((gesture) => typeof gesture === 'string')

  expect(tints.length).toBeGreaterThan(0)
  expect(tints.every(isHex)).toBe(true)
  expect(Object.keys(GESTURES)).toEqual(expect.arrayContaining(gestures))
})

test('Should look different in every state', () => {
  const poses = Object.values(STATES).map((spec) => {
    return JSON.stringify([spec.eyes, poseAt(spec, spec.still ?? 0)])
  })

  expect(new Set(poses).size).toBe(poses.length)
})

test('Should pulse with the voice while it speaks and listens', () => {
  const quiet = poseAt(STATES.speaking, 1, { level: 0 })
  const loud = poseAt(STATES.speaking, 1, { level: 1 })

  expect(loud.squash).toBeLessThan(quiet.squash)
  expect(loud.glow).toBeGreaterThan(quiet.glow)
  expect(poseAt(STATES.listening, 1, { level: 1 }).ripple).toBeGreaterThan(
    poseAt(STATES.listening, 1, { level: 0 }).ripple,
  )
})

test('Should babble by itself when there is no voice', () => {
  const squashes = seconds(6).map(
    (time) => poseAt(STATES.speaking, time).squash,
  )

  expect(rangeOf(squashes)).toBeGreaterThan(0.08)
})

test('Should roll from side to side when the shape allows it', () => {
  const later = { since: 7 * 0.7 }
  const star = poseAt(STATES.working, 5, { ...later, sides: 5 })
  const cat = poseAt(STATES.working, 5, { ...later, sides: 1 })

  expect(star.roll).toBeCloseTo((7 * TAU) / 5)
  expect(cat.roll).toBe(0)
  expect(Math.abs(cat.tilt)).toBeGreaterThan(5)
})

test.each([
  ['reading', 'yaw'],
  ['writing', 'x'],
] as const)('Should go along every line while %s', (state, channel) => {
  const places = seconds(12).map((time) => {
    return poseAt(STATES[state], time)[channel]
  })
  const steps = places.slice(1).map((place, index) => place - places[index]!)
  const returns = steps.filter((step) => step < 0)
  const advances = steps.filter((step) => step > 0)

  expect(returns.length).toBeGreaterThan(2)
  expect(advances.length).toBeGreaterThan(returns.length * 3)
  expect(Math.max(...returns)).toBeLessThan(-Math.max(...advances))
})

test('Should not move when it is offline', () => {
  expect(poseAt(STATES.offline, 1)).toEqual(poseAt(STATES.offline, 7.3))
})

test.each(states.filter(([state]) => state !== 'offline'))(
  'Should breathe while %s',
  (_, spec) => {
    const squashes = seconds(6).map((time) => poseAt(spec, time).squash)

    expect(rangeOf(squashes)).toBeGreaterThan(0.01)
  },
)

test('Should build a state on top of another one', () => {
  const focused = defineState({
    from: 'working',
    tint: ['#7c5cff', 0.4],
    pose: { open: 0.4 },
  })

  expect(focused.tint).toEqual(['#7c5cff', 0.4])
  expect(focused.motion).toBe(STATES.working.motion)
  expect(focused.pose?.open).toBe(0.4)
  expect(focused.pose?.pitch).toBe(STATES.working.pose?.pitch)
})

test('Should start custom states from idle by default', () => {
  expect(defineState({}).glances).toBe(STATES.idle.glances)
})
