import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { filmMarkup } from '../../src/film/markup.ts'
import type { BotijoOptions } from '../../src/options.ts'
import { filmOf } from '../../src/record-string.ts'
import type { Spot } from '../helpers.ts'
import { createSvg } from '../helpers.ts'
import { lightAt, playAt } from './player.ts'

const show = (options: BotijoOptions): Element => {
  const svg = createSvg()

  svg.innerHTML = filmMarkup(filmOf({ name: 'ada', ...options }))

  return svg
}

/** How far the longest hair of a body can get out of it. */
const HAIR = 6.8

const clippedIn = (svg: Element) => svg.querySelector('[clip-path]')!

test.each(CATALOG.finish)('Should draw one outline of a %s body', (finish) => {
  const svg = show({ finish })
  const colored = svg.querySelectorAll('[fill$="-b)"], [stroke$="-b)"]')

  expect(colored).toHaveLength(1)
  expect(svg.querySelectorAll('use[fill]:not([fill=none])')).toHaveLength(0)
})

test('Should move a body, its light and its clip in one piece', () => {
  const svg = show({ state: 'love', shape: 'circle' })
  const clip = svg.querySelector('clipPath')!
  const body = clippedIn(svg)

  expect(
    body.parentElement!.querySelector(':scope > animateTransform'),
  ).not.toBe(null)
  expect(clip.querySelectorAll('animate, animateTransform')).toHaveLength(0)
  expect(body.querySelectorAll('animateTransform')).toHaveLength(0)
})

test('Should take the fur of a plush body along with it', () => {
  const svg = show({ finish: 'plush', state: 'searching', shape: 'circle' })
  const edge = svg.querySelector('mask')!
  const fur = svg.querySelector('[mask]')!
  const moves = ':scope > animateTransform'
  const patches = [...fur.querySelectorAll(':scope g > animateTransform')]

  expect(fur.querySelector(moves)).not.toBe(null)
  expect(patches.map((move) => move.getAttribute('type'))).toEqual(
    Array.from({ length: 3 }, () => 'translate'),
  )
  expect(edge.querySelectorAll('path > animate')).toHaveLength(1)
  expect(edge.querySelectorAll('g > animateTransform')).toHaveLength(1)
  expect(svg.innerHTML).not.toMatch(/data-b|undefined|NaN|Infinity/)
})

test('Should record the fluff turning with the face', () => {
  const svg = show({ finish: 'fuzz', state: 'searching', shape: 'circle' })
  const moves = [...svg.querySelectorAll('[mask] g:has(> use) > *')].filter(
    ({ localName }) => localName === 'animateTransform',
  )

  // Three layers, once for their shade and once for their light.
  expect(new Set(moves.map((move) => move.parentElement)).size).toBe(3)
  expect(new Set(moves.map((move) => move.getAttribute('type')))).toEqual(
    new Set(['translate']),
  )
  expect(svg.innerHTML).not.toMatch(/data-b|undefined|NaN|Infinity/)
})

test('Should record the stitches turning with the face', () => {
  const svg = show({ finish: 'crochet', state: 'searching', shape: 'circle' })
  const clip = svg.querySelector('clipPath')!
  const stitches = [...svg.querySelectorAll('g:not([data-b]) > path')].filter(
    (path) => /^M[^Z]+$/.test(path.getAttribute('d')!),
  )
  const turning = stitches.filter((path) => {
    return path.querySelector('animate[attributeName=d]')
  })

  // The body takes them along, and nothing else moves them.
  expect(turning.length).toBeGreaterThan(3)
  expect(clip.querySelector('animateTransform')).toBeNull()
  expect(svg.querySelector('[id$="-z"] animateTransform')).toBeNull()
  expect(svg.innerHTML).not.toMatch(/data-b|undefined|NaN|Infinity/)
})

test.each([
  ['plush', 'triangle', 2.1],
  ['plush', 'flower', 5.6],
  ['plush', 'star', 3.5],
  ['crochet', 'triangle', 2.1],
  ['crochet', 'star', 3.5],
  ['crochet', 'pill', 2.8],
  ['fuzz', 'triangle', 2.1],
  ['fuzz', 'flower', 5.6],
  ['fuzz', 'hexagon', 4.2],
] as const)(
  'Should keep the %s edge of a rolling %s in place when it starts over',
  (finish, shape, seconds) => {
    const svg = show({ finish, state: 'working', shape })
    const isKnit = finish === 'crochet'
    const edge = svg.querySelector(isKnit ? 'clipPath path' : 'mask path')!
    const fur = svg.querySelector(isKnit ? '[clip-path]' : '[mask]')!
    const start = playAt(edge, 0, fur)
    const end = playAt(edge, seconds - 0.0001, fur)
    const jumps = start.map(([x, y], tuft) => {
      return Math.hypot(end[tuft]![0] - x, end[tuft]![1] - y)
    })

    expect(svg.querySelector('[dur]')!.getAttribute('dur')).toBe(`${seconds}s`)
    expect(Math.max(...jumps)).toBeLessThan(1)
  },
)

test('Should leave a gleam where it was, however the body moves', () => {
  const svg = show({ state: 'success' })
  const place = clippedIn(svg).parentElement!
  const anchor = svg.querySelector('g:has(> [fill$="-g)"])')!
  const spot: Spot = [20, 30]
  const strays = [0.2, 0.7, 1.3, 1.9].map((seconds) => {
    const [x, y] = lightAt(anchor, place, spot, seconds, 'transform')

    return Math.hypot(x - spot[0], y - spot[1])
  })

  expect(Math.max(...strays)).toBeLessThan(1.5)
})

test('Should have fabric for a plush body whatever it does', () => {
  const svg = show({ finish: 'plush', state: 'excited', shape: 'bunny' })
  const edge = svg.querySelector('mask path')!
  const [mask, skin] = ['mask', '[mask] rect'].map((selector) => {
    const part = svg.querySelector(selector)!

    return ['x', 'y', 'width', 'height'].map((side) => {
      return Number(part.getAttribute(side))
    })
  })
  const [x, y, width, height] = skin as [number, number, number, number]
  const canvas = createSvg()

  canvas.setAttribute('transform', 'translate(0 0)')

  expect(mask).toEqual(skin)

  for (let moment = 0; moment < 3; moment += 0.1) {
    for (const [left, top] of playAt(edge, moment, canvas)) {
      expect(left).toBeGreaterThan(x + HAIR)
      expect(left).toBeLessThan(x + width - HAIR)
      expect(top).toBeGreaterThan(y + HAIR)
      expect(top).toBeLessThan(y + height - HAIR)
    }
  }
})
