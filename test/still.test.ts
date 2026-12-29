import { expect, test } from 'vitest'
import { CATALOG } from '../src/catalog.ts'
import type { BotijoOptions } from '../src/options.ts'
import { levelOf, stillMarkup } from '../src/still.ts'
import { createSvg } from './helpers.ts'

const draw = (options: BotijoOptions): Element => {
  const svg = createSvg()

  svg.innerHTML = stillMarkup(options)

  return svg
}

const count = (svg: Element, selector: string): number => {
  return svg.querySelectorAll(selector).length
}

test.each(CATALOG.finish)(
  'Should define every id a still %s uses',
  (finish) => {
    for (const state of CATALOG.state) {
      const svg = draw({ name: 'ada', finish, state, shadow: true })
      const used = [...svg.innerHTML.matchAll(/(?:url\(|href=")#([^)"]+)/g)]

      expect(used.length).toBeGreaterThan(0)

      for (const [, id] of used) {
        expect(count(svg, `[id="${id}"]`)).toBe(1)
      }
    }
  },
)

test('Should write its outline only once', () => {
  const svg = draw({ name: 'ada' })
  const outline = svg.querySelector('clipPath path')!.getAttribute('d')!

  expect(svg.innerHTML.split(outline)).toHaveLength(2)
  expect(count(svg, 'use')).toBe(3)
})

test('Should leave out whatever only shows in motion', () => {
  expect(count(draw({ state: 'idle' }), '[data-b=gleam]')).toBe(0)
  expect(count(draw({ state: 'idle' }), '[data-b=light]')).toBe(0)
})

test('Should keep the light of a state that glows', () => {
  expect(count(draw({ state: 'thinking' }), '[data-b=light]')).toBe(1)
})

test('Should keep the loudness between silence and full volume', () => {
  const levels = [0.4, -2, 80, Number.NaN, () => 0.7, () => 9]

  expect(levels.map((level) => levelOf({ level }))).toEqual([
    0.4, 0, 1, 0, 0.7, 1,
  ])
  expect(levelOf({})).toBeUndefined()
})

const idsOf = (markup: string): string[] => {
  return [...markup.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id!)
}

test('Should tell apart the ids of two equal bots by their mark', () => {
  const [plain, one, two] = [undefined, 'r1', 'r2'].map((mark) => {
    return stillMarkup({ name: 'ada' }, undefined, mark)
  }) as [string, string, string]

  expect(plain).toBe(stillMarkup({ name: 'ada' }))
  expect(one.replaceAll('r1', '')).toBe(plain)
  expect(new Set([...idsOf(one), ...idsOf(two)]).size).toBe(
    idsOf(plain).length * 2,
  )
})
