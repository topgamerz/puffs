import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { defineShape } from '../../src/core/define-shape.ts'
import { lookOf } from '../../src/look.ts'
import type { Pose } from '../../src/motion/pose.ts'
import type { BotijoOptions } from '../../src/options.ts'
import { sceneMarkup } from '../../src/render/scene.ts'
import { frameOf } from '../helpers.ts'

const draw = (options: BotijoOptions, pose?: Partial<Pose>): Element => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')

  svg.innerHTML = sceneMarkup(lookOf(options, 'id').rig, frameOf(options, pose))

  return svg
}

const count = (svg: Element, selector: string): number => {
  return svg.querySelectorAll(selector).length
}

const sizeOf = (finish: BotijoOptions['finish']): number => {
  return draw({ finish }).outerHTML.length
}

const options = (['state', 'shape', 'color', 'eyes'] as const).flatMap((key) =>
  CATALOG[key].map((value) => [key, value] as const),
)

test.each(options)(
  'Should draw %s="%s" without broken numbers',
  (key, value) => {
    for (const finish of CATALOG.finish) {
      const { outerHTML } = draw({ name: 'ada', finish, [key]: value })

      expect(outerHTML).not.toMatch(/NaN|undefined|Infinity|null|\[object/)
    }
  },
)

test.each(CATALOG.finish)('Should define every id that %s uses', (finish) => {
  for (const size of [24, 96]) {
    const svg = draw({ name: 'ada', finish, size, shadow: true })
    const used = [...svg.outerHTML.matchAll(/url\(#([^)]+)\)/g)]

    expect(used.length).toBeGreaterThan(0)

    for (const [, id] of used) {
      expect(count(svg, `[id="${id}"]`)).toBe(1)
    }
  }
})

test.each(CATALOG.finish)('Should be able to repaint all of %s', (finish) => {
  const look = { name: 'ada', finish, shadow: true }
  const frame = frameOf(look)

  for (const node of draw(look).querySelectorAll('[data-b]')) {
    expect(Object.keys(frame)).toContain(node.getAttribute('data-b'))
  }
})

test('Should spend as little as each finish needs', () => {
  expect(sizeOf('matte')).toBeLessThan(sizeOf('gloss'))
  expect(sizeOf('flat')).toBeLessThan(sizeOf('matte') / 2)
})

test('Should only leave out the reflections of a matte bot', () => {
  const matte = draw({ finish: 'matte' })

  expect(count(matte, '[data-b=streak], [data-b=spot]')).toBe(0)
  expect(count(matte, '[data-b=light]')).toBe(1)
  expect(count(draw({ finish: 'gloss' }), '[data-b=streak]')).toBe(1)
})

test('Should draw nothing but an outline and two eyes in line', () => {
  const svg = draw({ finish: 'line' })
  const body = svg.querySelector('[data-b=skin]')!

  expect(count(svg, 'path')).toBe(3)
  expect(body.getAttribute('fill')).toBe('none')
  expect(body.getAttribute('stroke')).toBe('url(#id-b)')
})

test('Should skip the expensive filters at small sizes', () => {
  expect(count(draw({ size: 96 }), 'filter')).toBe(2)
  expect(count(draw({ size: 24 }), 'filter')).toBe(0)
  expect(draw({ size: 24 }).innerHTML).not.toContain('filter=')
})

test('Should make room for the shadow only when there is one', () => {
  expect(count(draw({}), '[data-b=shadow]')).toBe(0)
  expect(count(draw({ shadow: true }), 'g > [data-b=shadow]')).toBe(1)
})

test('Should shrink and fade the shadow as the bot jumps', () => {
  const ground = frameOf({ shadow: true }).shadow!
  const air = frameOf({ shadow: true }, { y: -20 }).shadow!

  expect(air.rx).toBeLessThan(Number(ground.rx))
  expect(air.opacity).toBeLessThan(Number(ground.opacity))
  expect(air.cy).toBe(ground.cy)
})

test('Should not let a reflection touch the eyes on a small face', () => {
  const roomy = frameOf({ shape: 'circle' }).spot!
  const narrow = frameOf({
    shape: defineShape({ parts: [[-60, 0, 8, 60, 0, 8]] }),
  }).spot!

  expect(roomy.r).toBe(2)
  expect(narrow.r).toBeLessThan(1)
})

test('Should sweep the light across the body', () => {
  const [start, middle, later, end] = [0, 0.5, 0.7, 1].map((gleam) => {
    return frameOf({}, {}, { gleam }).gleam!
  })

  expect(start!.opacity).toBe(0)
  expect(middle!.opacity).toBeGreaterThan(0)
  expect(later!.transform).not.toBe(middle!.transform)
  expect(end!.opacity).toBe(0)
})
