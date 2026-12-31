import { Resvg } from '@resvg/resvg-js'
import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { defineShape } from '../../src/core/define-shape.ts'
import { lookOf } from '../../src/look.ts'
import type { Pose } from '../../src/motion/pose.ts'
import type { BotijoOptions } from '../../src/options.ts'
import { fluffOf, hemOf } from '../../src/render/fuzz.ts'
import { sceneMarkup } from '../../src/render/scene.ts'
import type { Spot } from '../helpers.ts'
import { depthOf, frameOf, spotsOf } from '../helpers.ts'

const SIZE = 200
const FUZZ = { finish: 'fuzz', shape: 'circle' } as const

const draw = (options: BotijoOptions, pose?: Partial<Pose>): Element => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')

  svg.innerHTML = sceneMarkup(lookOf(options, 'id').rig, frameOf(options, pose))

  return svg
}

const LONG_ARM = defineShape({
  parts: [
    [0, 0, 25],
    [280, 280, 3],
  ],
  softness: 1,
})

/** How far the barest spot of a body is from the nearest fibre. */
const barestOf = (options: BotijoOptions, pose: Partial<Pose>): number => {
  const svg = draw(options, pose)
  const place = svg.querySelector('[data-b=bot]')!.getAttribute('transform')
  const fluff = svg.querySelector('[data-b=pelt]')!.outerHTML
  const patch = svg.querySelector('[id="id-h"]')!.outerHTML
  const { pixels } = new Resvg(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${SIZE}" height="${SIZE}"><defs>${patch}</defs>${fluff}</svg>`,
  ).render()
  const outline = spotsOf(String(frameOf(options, pose).skin!.d))
  let barest = 0

  expect(place).toMatch(/^translate/)

  for (let y = 1; y < 100; y += 3) {
    for (let x = 1; x < 100; x += 3) {
      // The fluff of the edge covers the rest.
      if (depthOf(outline, [x, y]) < 3) continue

      let near = 1
      const isBare = (reach: number): boolean => {
        for (let turn = 0; turn < 24; turn++) {
          const angle = (turn / 12) * Math.PI
          const col = Math.round((x + Math.cos(angle) * reach) * 2)
          const row = Math.round((y + Math.sin(angle) * reach) * 2)

          if (pixels[(row * SIZE + col) * 4 + 3]! > 24) return false
        }

        return true
      }

      while (near < 12 && isBare(near)) near += 0.5
      barest = Math.max(barest, near)
    }
  }

  return barest
}

test.each([
  ...CATALOG.shape.map((shape) => ({ name: shape, shape })),
  { name: 'one with a long arm', shape: LONG_ARM },
])('Should leave no bald spot on $name however it turns', ({ shape }) => {
  const poses = [{}, { yaw: 0.6, pitch: 0.4 }, { yaw: -0.6, pitch: -0.5 }]

  for (const pose of poses) {
    expect(barestOf({ ...FUZZ, shape }, pose)).toBeLessThan(6)
  }
})

test('Should take the front of the fluff farther than its sides', () => {
  const ways = [0, 1, 2].map((layer) => {
    const [from, to] = [{ yaw: 0 }, { yaw: 0.6 }].map((pose) => {
      return spotsOf(
        String(frameOf(FUZZ, pose)[`coat${layer}`]!.transform),
      )[0]![0]
    })

    return to! - from!
  })

  expect(ways[0]).toBeGreaterThan(2)
  expect(ways[1]).toBeGreaterThan(ways[0]! + 2)
  expect(ways[2]).toBeGreaterThan(ways[1]! + 2)
})

test('Should lay felt under the fluff, except on a small bot', () => {
  const [large, small] = [96, 24].map((size) => draw({ ...FUZZ, size }))
  const tones = [...large!.querySelectorAll('pattern > *')].map((fibres) => {
    return fibres.getAttribute('data-b')
  })

  expect(tones).toEqual(['shade', 'shine'])
  expect(large!.querySelector('[data-b=felt] + [data-b=pelt]')).not.toBeNull()
  expect(small!.querySelector('pattern, [data-b=felt]')).toBeNull()
  expect(small!.innerHTML.length).toBeLessThan(large!.innerHTML.length)
})

const patchOf = (options: BotijoOptions) => {
  return draw(options).querySelector('[id="id-h"]')!.getAttribute('d')
}

test('Should tangle the fluff once for all bots', () => {
  expect(patchOf({ ...FUZZ, name: 'ada' })).toBe(
    patchOf({ ...FUZZ, name: 'bob', shape: 'cat' }),
  )
})

test('Should grow fewer fibres on the edge of a bot that is seen small', () => {
  const [large, seenSmall, small] = [
    fluffOf(false, 0.1),
    fluffOf(false, 0.4),
    fluffOf(true),
  ].map(({ fringe }) => fringe(0).split('q').length - 1)

  expect(seenSmall).toBe(large! / 2)
  expect(small).toBeLessThan(seenSmall!)
})

test('Should grow short fibres out of the edge of a sign', () => {
  // A square of 10 by 10, which goes around clockwise.
  const square: Spot[] = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ]
  const roots = [...hemOf(square).matchAll(/M(-?\d+) ?(-?\d+)q/g)]

  expect(roots.length).toBeGreaterThan(50)
  expect(hemOf([])).toBe('')

  for (const [, x, y] of roots) {
    const root: Spot = [Number(x) / 10, Number(y) / 10]

    expect(Math.abs(depthOf(square, root))).toBeLessThan(0.1)
  }
})
