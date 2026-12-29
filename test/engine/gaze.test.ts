import { expect, test } from 'vitest'
import type { Goal } from '../../src/engine/gaze.ts'
import { blinking, chaseGaze, goalOf } from '../../src/engine/gaze.ts'
import type { Pose } from '../../src/motion/pose.ts'
import { REST } from '../../src/motion/pose.ts'
import { gazeOf } from '../../src/render/eyes.ts'
import type { Glyph } from '../../src/render/glyphs.ts'

const goalFor = (pose: Partial<Pose>, goal?: Goal, glyph?: Glyph): Goal => {
  return goalOf(goal, 'pill', { ...REST, ...pose }, 1, glyph)
}

test('Should draw the eyes that a pose asks for', () => {
  const pose = { ...REST, open: 0.4, slant: 0.3 }

  expect(goalFor(pose).gaze).toEqual(gazeOf('pill', pose, 1))
})

test('Should keep the eyes of a bot that only looks elsewhere', () => {
  const goal = goalFor({ open: 0.8 })

  expect(goalFor({ open: 0.8, yaw: 0.5, pitch: 0.2, x: 9 }, goal)).toBe(goal)
  expect(goalFor({ open: 0.8001 }, goal)).toBe(goal)
})

test.each([
  ['open', { open: 0.5 }],
  ['wink', { wink: 0.5 }],
  ['wide', { wide: 0.5 }],
  ['slant', { slant: 0.5 }],
  ['arc', { arc: 0.5 }],
] as const)('Should draw other eyes when they change in %s', (_, pose) => {
  expect(goalFor(pose, goalFor({})).gaze).not.toEqual(goalFor({}).gaze)
})

test('Should never add up what does not show', () => {
  const first = goalFor({ open: 0.5 })
  let goal = first

  for (let open = 0.5; open < 0.51; open += 0.0004) {
    goal = goalFor({ open }, goal)
  }

  expect(goal).not.toBe(first)
  expect(goal.shape[0]).toBeCloseTo(0.51, 2)
})

test('Should keep the glyphs that do not spin', () => {
  const [heart, swirl] = (['heart', 'swirl'] as const).map((glyph) => {
    const goal = goalFor({}, undefined, glyph)

    return goalFor({}, goal, glyph) === goal
  })

  expect(heart).toBe(true)
  expect(swirl).toBe(false)
})

test('Should stop chasing the eyes that it has reached', () => {
  const { gaze: goal } = goalFor({ open: 0.4 })
  let { gaze } = goalFor({ open: 0.9 })

  gaze = chaseGaze(gaze, goal, 0.5)
  expect(gaze).not.toEqual(goal)

  for (let turn = 0; turn < 20; turn++) gaze = chaseGaze(gaze, goal, 0.5)

  expect(gaze[0]).toBe(goal[0])
  expect(gaze[1]).toBe(goal[1])
})

test('Should close the eyes without forgetting them', () => {
  const { gaze } = goalFor({})
  const tops = blinking(gaze, 1).map((eye) => {
    return Math.max(...eye.map(([, y]) => Math.abs(y)))
  })

  expect(blinking(gaze, 0)).toBe(gaze)
  expect(Math.max(...tops)).toBeLessThan(1.2)
})
