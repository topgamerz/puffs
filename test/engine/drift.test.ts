import { expect, test } from 'vitest'
import type { Puppet } from '../../src/engine/posture.ts'
import {
  act,
  advance,
  changeIn,
  createPuppet,
  direct,
  frameOf,
  repaint,
} from '../../src/engine/puppet.ts'
import { SHINE } from '../../src/motion/gestures.ts'
import type { BotijoOptions } from '../../src/options.ts'
import type { Outline } from '../../src/render/eyes.ts'
import type { Spot } from '../helpers.ts'
import { createSvg, numbersOf } from '../helpers.ts'

const bring = (options: BotijoOptions): Puppet => {
  return createPuppet(createSvg(), { name: 'ada', ...options }, 'id')
}

/** Where every point of a bot is, on its canvas. */
const pointsOf = (puppet: Puppet): Spot[] => {
  const { skin, eyeL, eyeR, bot } = frameOf(puppet, (shape: Outline) => shape)
  const [x, y] = numbersOf(String(bot!.transform)) as [number, number]

  return [skin, eyeL, eyeR].flatMap((part) => {
    return (part!.d as Outline).map(([left, top]): Spot => [left + x, top + y])
  })
}

const furthest = (from: readonly Spot[], to: readonly Spot[]): number => {
  return Math.max(
    ...from.map(([x, y], index) => {
      const [toX, toY] = to[index]!

      return Math.hypot(toX - x, toY - y)
    }),
  )
}

test.each([
  { state: 'idle', shape: 'circle' },
  { state: 'excited', shape: 'bunny' },
  { state: 'confused', shape: 'star' },
  { state: 'laughing', shape: 'cloud' },
  { state: 'searching', shape: 'triangle' },
  { state: 'thinking', shape: 'cat' },
  { state: 'working', shape: 'drop' },
  { state: 'shy', shape: 'heart' },
] as const)(
  'Should never say that $state goes less far than it does',
  (options) => {
    const puppet = bring(options)
    let widest = 0

    for (let turn = 0; turn < 60; turn++) {
      repaint(puppet)

      const before = pointsOf(puppet)

      for (let frame = 0; frame <= turn % 5; frame++) advance(puppet, 1 / 60)

      const drift = changeIn(puppet)
      const gone = furthest(before, pointsOf(puppet))

      if (drift === Infinity) continue

      widest = Math.max(widest, gone)
      expect(gone).toBeLessThan(drift + 0.05)
    }

    expect(widest).toBeGreaterThan(0)
  },
)

test('Should not take a bot that waits for one that has changed', () => {
  const puppet = bring({ state: 'idle' })

  repaint(puppet)

  expect(changeIn(puppet)).toBe(0)
})

test.each([
  ['colour', { name: 'ada', color: 'sky' }],
  ['shape', { name: 'ada', shape: 'star' }],
  ['eyes', { name: 'ada', eyes: 'big' }],
] as const)('Should always draw a new %s', (_, options) => {
  const puppet = createPuppet(
    createSvg(),
    { name: 'ada', color: 'cherry', shape: 'circle', eyes: 'dot' },
    'id',
  )

  direct(puppet, options)
  advance(puppet, 1 / 60)

  expect(changeIn(puppet)).toBe(Infinity)
})

test('Should always draw a gleam, which moves on its own', () => {
  const puppet = bring({ state: 'idle' })

  act(puppet, SHINE)
  advance(puppet, 0.2)
  repaint(puppet)
  advance(puppet, 1 / 60)

  expect(changeIn(puppet)).toBe(Infinity)
})
