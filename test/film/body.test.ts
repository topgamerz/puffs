import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { filmMarkup } from '../../src/film/markup.ts'
import type { BotijoOptions } from '../../src/options.ts'
import { filmOf } from '../../src/record-string.ts'
import type { Spot } from '../helpers.ts'
import { createSvg } from '../helpers.ts'
import { lightAt } from './player.ts'

const show = (options: BotijoOptions): Element => {
  const svg = createSvg()

  svg.innerHTML = filmMarkup(filmOf({ name: 'ada', ...options }))

  return svg
}

const clippedIn = (svg: Element) => svg.querySelector('[clip-path]')!

test.each(CATALOG.finish)('Should draw one outline of a %s body', (finish) => {
  const svg = show({ finish })
  const colored = svg.querySelectorAll('[fill$="-b)"], [stroke$="-b)"]')

  expect(colored).toHaveLength(1)
  expect(svg.querySelectorAll('use[fill]')).toHaveLength(0)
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
