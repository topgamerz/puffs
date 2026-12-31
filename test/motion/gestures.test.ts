import { expect, test } from 'vitest'
import { perform } from '../../src/engine/acts.ts'
import { defineGesture } from '../../src/motion/define.ts'
import type { GestureSpec } from '../../src/motion/gestures.ts'
import { CHEER, GESTURES, POKE, SHINE } from '../../src/motion/gestures.ts'
import type { Pose } from '../../src/motion/pose.ts'
import { CHANNELS, REST } from '../../src/motion/pose.ts'
import { STATES } from '../../src/motion/states.ts'

const parts = { CHEER, POKE, SHINE }
const gestures = Object.entries({ ...GESTURES, ...parts })

const poseAt = (spec: GestureSpec, elapsed: number): Pose => {
  const pose = { ...REST }

  perform([{ spec, start: 0 }], elapsed, pose)

  return pose
}

test.each(gestures)('Should hand the pose back when %s ends', (_, spec) => {
  const pose = poseAt(spec, spec.seconds)

  for (const channel of CHANNELS) {
    expect(pose[channel]).toBeCloseTo(REST[channel], 1)
  }
})

test.each(gestures)('Should have something to show for %s', (_, spec) => {
  const { kick, spins, flips, gleams, track } = spec

  expect(Boolean(kick ?? spins ?? flips ?? gleams ?? track)).toBe(true)
  expect(spec.seconds).toBeGreaterThan(0.3)
  expect(spec.seconds).toBeLessThan(1.5)
})

test('Should tell every gesture from the others', () => {
  const acts = gestures.map(([, spec]) => {
    const poses = [0.2, 0.4, 0.6, 0.8].map((part) => {
      return poseAt(spec, spec.seconds * part)
    })

    return JSON.stringify([spec.kick, spec.spins, spec.flips, poses])
  })

  expect(new Set(acts).size).toBe(acts.length)
})

test('Should always end up facing the front and standing up', () => {
  for (const [, { spins = 0, flips = 0 }] of gestures) {
    expect(Number.isInteger(spins)).toBe(true)
    expect(Number.isInteger(flips)).toBe(true)
  }
})

test('Should open the eye again before a wink is over', () => {
  expect(poseAt(GESTURES.wink, 0.1).wink).toBe(1)
  expect(poseAt(GESTURES.wink, 0.5).wink).toBe(0)
})

test('Should squeeze the eyes before it gets angry', () => {
  expect(STATES.angry.enter).toBe(POKE)
  expect(poseAt(POKE, 0.1).open).toBe(0)
})

test('Should only play by name what can be told from the rest', () => {
  expect(Object.keys(GESTURES)).toEqual([
    'hop',
    'nod',
    'shake',
    'wink',
    'spin',
    'flip',
    'pop',
    'gasp',
    'sigh',
  ])
})

test('Should come out of nothing when it pops', () => {
  expect(poseAt(GESTURES.pop, 0.1).puff).toBeLessThan(0.1)
  expect(poseAt(GESTURES.pop, 0.4).puff).toBe(1)
})

test('Should build a gesture on top of another one', () => {
  const slow = defineGesture({
    from: 'nod',
    seconds: 2,
    kick: { ripple: 4 },
    track: { squash: [0, 0.1, 0], tilt: [0, 6, 0] },
  })

  expect(slow.seconds).toBe(2)
  expect(slow.kick).toEqual({ ripple: 4 })
  expect(slow.track?.pitch).toBe(GESTURES.nod.track?.pitch)
  expect(slow.track?.squash).toEqual([0, 0.1, 0])
  expect(slow.track?.tilt).toEqual([0, 6, 0])
})

test('Should start custom gestures from scratch by default', () => {
  const lean = defineGesture({ track: { tilt: [0, 8, 0] } })

  expect(lean.seconds).toBe(1)
  expect(poseAt(lean, 0.5)).toEqual({ ...REST, tilt: 8 })
  expect(poseAt(lean, 1)).toEqual(REST)
})
