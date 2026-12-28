import { expect, test } from 'vitest'
import type { Puppet } from '../../src/engine/posture.ts'
import { act, advance, createPuppet, direct } from '../../src/engine/puppet.ts'
import { isStraight } from '../../src/film/straight.ts'
import type { Pose } from '../../src/motion/pose.ts'
import { createSvg } from '../helpers.ts'

const createBot = (): Puppet => {
  return createPuppet(createSvg(), { name: 'ada', shape: 'circle' }, 'id')
}

const posed = (puppet: Puppet, pose: Partial<Pose>, lid = 0): Puppet => {
  return { ...puppet, pose: { ...puppet.pose, ...pose }, lid }
}

test('Should know when a bot goes straight from one pose to another', () => {
  const bot = createBot()
  const [from, to] = [posed(bot, { x: 0 }), posed(bot, { x: 8 })]

  expect(isStraight(from, posed(bot, { x: 2 }), to, 0.25)).toBe(true)
  expect(isStraight(from, posed(bot, { x: 2 }), to, 0.5)).toBe(false)
})

test('Should notice a blink', () => {
  const bot = createBot()

  expect(isStraight(bot, posed(bot, {}, 1), bot, 0.5)).toBe(false)
})

test('Should never skip a bot that turns into another one', () => {
  const bot = createBot()
  const before = { ...bot, form: { ...bot.form } }

  direct(bot, { name: 'ada', shape: 'star' })
  advance(bot, 1 / 30)

  expect(isStraight(before, before, bot, 0.5)).toBe(false)
})

test('Should never skip a turn, nor the start of a gesture', () => {
  const before = createBot()
  const hopping = createBot()
  const spinning = createBot()

  act(hopping, 'hop')
  act(spinning, 'spin')

  expect(
    isStraight(before, before, { ...before, acts: hopping.acts }, 0.5),
  ).toBe(false)
  expect(isStraight(spinning, spinning, spinning, 0.5)).toBe(false)
  expect(isStraight(hopping, hopping, hopping, 0.5)).toBe(true)
})
