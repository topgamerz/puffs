import { expect, test } from 'vitest'
import { recordBotijo } from '../../src/index.ts'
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
