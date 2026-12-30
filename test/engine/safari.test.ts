import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Animation, BotijoElement } from '../../src/engine/animate.ts'
import { animateBotijo } from '../../src/engine/animate.ts'
import { isSafari, layOut } from '../../src/engine/safari.ts'
import { recordBotijo } from '../../src/index.ts'
import { SHINE } from '../../src/motion/gestures.ts'
import type { BotijoOptions } from '../../src/options.ts'
import {
  createSvg,
  fakeScreen,
  frames,
  numbersOf,
  spotsOf,
} from '../helpers.ts'

const running: Animation[] = []

const browseWith = (vendor: string): void => {
  vi.spyOn(navigator, 'vendor', 'get').mockReturnValue(vendor)
}

const bring = (options: BotijoOptions = {}): BotijoElement => {
  const screen = fakeScreen()
  const svg = createSvg() as BotijoElement

  running.push(animateBotijo(svg, { name: 'ada', shape: 'star', ...options }))
  screen.show(true)
  frames(2)

  return svg
}

const attr = (svg: Element, key: string, name: string): string => {
  return svg.querySelector(`[data-b=${key}]`)!.getAttribute(name)!
}

/** How far the lights are from the edge of the body they are on. */
const strayOf = (svg: Element): number => {
  const place = attr(svg, 'lights', 'transform')
  const [a, b, c, d, x, y] = place.startsWith('matrix')
    ? (numbersOf(place) as [number, number, number, number, number, number])
    : [1, 0, 0, 1, 0, 0]
  const edge = spotsOf(attr(svg, 'skin', 'd').replace('Z', ''))
  const lit = spotsOf(attr(svg, 'decal', 'd').replace('Z', ''))

  return Math.max(
    ...lit.map(([left, top], index) => {
      const [toX, toY] = edge[index]!

      return Math.hypot(
        a * left + c * top + x - toX,
        b * left + d * top + y - toY,
      )
    }),
  )
}

beforeEach(() => {
  browseWith('Apple Computer, Inc.')
})

afterEach(() => {
  for (const animation of running.splice(0)) animation.stop()

  document.body.replaceChildren()
  vi.useRealTimers()
})

test('Should know Safari from the rest, and from what is not a browser', () => {
  expect(isSafari()).toBe(true)

  browseWith('Google Inc.')
  expect(isSafari()).toBe(false)

  browseWith('')
  expect(isSafari()).toBe(false)

  vi.stubGlobal('navigator', {})
  expect(isSafari()).toBe(false)

  vi.stubGlobal('navigator', undefined)
  expect(isSafari()).toBe(false)
})

test('Should have the page laid out at once only in Safari', () => {
  const svg = createSvg()
  const read = vi.spyOn(svg, 'getBoundingClientRect')

  layOut(svg)
  expect(read).toHaveBeenCalledTimes(1)

  browseWith('Google Inc.')
  layOut(svg)
  expect(read).toHaveBeenCalledTimes(1)
})

test.each([
  'gloss',
  'matte',
  'pearl',
  'glass',
  'plush',
  'crochet',
  'fuzz',
] as const)(
  'Should draw the lights of a %s bot away from all that moves',
  (finish) => {
    const svg = bring({ finish })
    const marker = svg.querySelector('marker:has([data-b=decal])')!
    const lights = svg.querySelector('[data-b=lights]')!

    expect(marker.closest('[data-b]')).toBe(null)
    expect(lights.closest('[data-b=bot]')).not.toBe(null)
    expect(lights.getAttribute('marker-start')).toBe(`url(#${marker.id})`)
    expect(svg.querySelectorAll('[data-b=bot] [filter*="-h"]')).toHaveLength(0)
  },
)

test.each(['plush', 'fuzz'] as const)(
  'Should keep the hair of a %s bot, one patch at a time',
  (finish) => {
    const svg = bring({ finish })
    const patches = [...svg.querySelectorAll('[data-b^=coat]')]

    expect(patches).toHaveLength(3)
    expect(svg.querySelectorAll('[data-b=bot] use')).toHaveLength(0)

    for (const patch of patches) {
      const id = patch.getAttribute('marker-start')!.slice(5, -1)
      const hair = svg.querySelector(`[id="${id}"] [data-b=shine]`)!

      expect(hair.querySelectorAll('use').length).toBeGreaterThan(0)
      // Only what goes through a filter is kept.
      expect(hair.closest('[filter]')).not.toBe(null)
    }
  },
)

test.each(['flat', 'line'] as const)(
  'Should draw a %s bot as anywhere else',
  (finish) => {
    const svg = bring({ finish })

    expect(svg.querySelectorAll('marker')).toHaveLength(0)
  },
)

test('Should draw small bots as anywhere else', () => {
  const svg = bring({ size: 24 })

  expect(svg.querySelectorAll('marker')).toHaveLength(0)
  expect(svg.querySelectorAll('[data-b=lights]')).toHaveLength(0)
})

test('Should draw bots in one piece in other browsers', () => {
  browseWith('Google Inc.')

  const svg = bring()

  expect(svg.querySelectorAll('marker')).toHaveLength(0)
  expect(svg.querySelectorAll('[data-b=skin][filter]')).toHaveLength(2)
})

test('Should seldom draw the lights of a calm bot, only place them', () => {
  const svg = bring({ state: 'idle' })
  const drawn = new Set<string>()
  const placed = new Set<string>()

  for (let frame = 0; frame < 120; frame++) {
    frames(1)
    drawn.add(attr(svg, 'decal', 'd'))
    placed.add(attr(svg, 'lights', 'transform'))
    expect(strayOf(svg)).toBeLessThan(0.5)
  }

  expect(drawn.size).toBeLessThan(6)
  expect(placed.size).toBeGreaterThan(20)
})

test('Should draw the lights again as often as a wild bot needs', () => {
  const svg = bring({ state: 'excited' })
  const drawn = new Set<string>()

  for (let frame = 0; frame < 60; frame++) {
    frames(1)
    drawn.add(attr(svg, 'decal', 'd'))
    expect(strayOf(svg)).toBeLessThan(0.5)
  }

  expect(drawn.size).toBeGreaterThan(6)
})

test('Should not paint a light that is off', () => {
  const svg = bring({ state: 'idle' })
  const seen = new Set<string>()

  expect(attr(svg, 'light', 'visibility')).toBe('hidden')
  expect(attr(svg, 'gleam', 'visibility')).toBe('hidden')

  svg.play(SHINE)

  for (let frame = 0; frame < 90; frame++) {
    frames(1)
    seen.add(attr(svg, 'gleam', 'visibility'))
    expect(attr(svg, 'gleam', 'visibility')).toBe(
      attr(svg, 'gleam', 'fill-opacity') === '0' ? 'hidden' : 'visible',
    )
  }

  expect([...seen]).toContain('visible')
})

test('Should still record films, and with nothing of its own', () => {
  const film = recordBotijo({ name: 'ada', finish: 'plush' })

  browseWith('Google Inc.')

  expect(film).toBe(recordBotijo({ name: 'ada', finish: 'plush' }))
})
