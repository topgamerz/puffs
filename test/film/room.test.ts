import { expect, test } from 'vitest'
import { poseOf, recordBotijo } from '../../src/index.ts'
import { playAt, readAt } from './player.ts'

const numbersIn = (text: string): number[] => text.split(' ').map(Number)

test.each([
  ['waiting', 'bunny'],
  ['excited', 'circle'],
  ['confused', 'triangle'],
  ['writing', 'heart'],
] as const)('Should have room for all that happens in %s', (state, shape) => {
  const { documentElement: svg } = new DOMParser().parseFromString(
    recordBotijo({ name: 'ada', shape, state }),
    'image/svg+xml',
  )
  const [left, top, side] = numbersIn(svg.getAttribute('viewBox')!)
  const outline = svg.querySelector('clipPath path')!
  const body = svg.querySelector('g:has(> [clip-path])')!
  const spots = Array.from({ length: 60 }, (_, index) => {
    const moment = index / 15
    const [across, down] = readAt(body.parentElement!, 'transform', moment)

    return playAt(outline, moment, body).map(([x, y]) => {
      return [x + across!, y + down!]
    })
  }).flat()
  const xs = spots.map(([x]) => x!)
  const ys = spots.map(([, y]) => y!)

  expect(Math.min(...xs)).toBeGreaterThan(left! - 0.1)
  expect(Math.min(...ys)).toBeGreaterThan(top! - 0.1)
  expect(Math.max(...xs)).toBeLessThan(left! + side! + 0.1)
  expect(Math.max(...ys)).toBeLessThan(top! + side! + 0.1)
})

test('Should keep a notification in frame on every hop and in the reduced motion still', () => {
  const options = {
    state: 'waiting',
    shape: 'squircle',
    badge: 'question',
  } as const
  const source = recordBotijo(options)
  const { radius } = poseOf(options).badge!
  const { documentElement: svg } = new DOMParser().parseFromString(
    source,
    'image/svg+xml',
  )
  const [left, top, side] = numbersIn(svg.getAttribute('viewBox')!)
  const badges = [...svg.querySelectorAll('g[pointer-events=none]')]

  expect(badges).toHaveLength(2)
  expect(badges[0]!.querySelector('animateTransform')).not.toBeNull()
  expect(badges[1]!.querySelector('animateTransform')).toBeNull()

  for (const badge of badges) {
    for (let step = 0; step < 90; step++) {
      const [x, y] = readAt(badge, 'transform', step / 30)
      const [dx, dy] = readAt(badge.parentElement!, 'transform', step / 30)

      expect(x! + dx! + radius).toBeLessThanOrEqual(left! + side! + 0.2)
      expect(y! + dy! - radius).toBeGreaterThanOrEqual(top! - 0.2)
    }
  }
})
