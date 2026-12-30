import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { defineShape } from '../../src/core/define-shape.ts'
import { lookOf } from '../../src/look.ts'
import type { Pose } from '../../src/motion/pose.ts'
import type { BotijoOptions } from '../../src/options.ts'
import { sceneMarkup } from '../../src/render/scene.ts'
import { stillMarkup } from '../../src/still.ts'
import type { Spot } from '../helpers.ts'
import { boxOf, frameOf, spotsOf } from '../helpers.ts'

const draw = (options: BotijoOptions, pose?: Partial<Pose>): Element => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')

  svg.innerHTML = sceneMarkup(lookOf(options, 'id').rig, frameOf(options, pose))

  return svg
}

const PLUSH = { shape: 'circle', finish: 'plush' } as const

/** Where a patch of the fur of a round bot is on its body. The last is in front. */
const coatAt = (pose: Partial<Pose>, patch = 2): Spot => {
  return spotsOf(String(frameOf(PLUSH, pose)[`coat${patch}`]!.transform))[0]!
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
    const used = [...svg.outerHTML.matchAll(/(?:url\(|href=")#([^)"]+)/g)]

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

test('Should cut the fur of a plush bot with an edge of hair', () => {
  const svg = draw({ finish: 'plush', shadow: true })
  const edge = svg.querySelector('mask')!
  const fur = svg.querySelector(`[mask="url(#${edge.id})"]`)!

  expect(count(edge, '[data-b=skin]')).toBe(1)
  expect(count(edge, '[data-b=fringe]')).toBe(1)
  // Long hair swings loose.
  expect(count(edge, '[data-b=wisps] [data-b=wisp]')).toBe(1)
  expect(count(fur, '[data-b^=coat] use')).toBeGreaterThan(0)
  expect(count(fur, '[data-b=eyeL], [data-b=eyeR], [data-b=shadow]')).toBe(0)
  expect(count(svg, '[data-b=streak], [data-b=spot]')).toBe(0)
  expect(count(draw({ finish: 'matte' }), 'mask')).toBe(0)
})

test.each([
  ['plush', 96, 2],
  ['plush', 24, 1],
  ['fuzz', 96, 1],
  ['fuzz', 24, 1],
] as const)(
  'Should repeat the hair of a still %s bot of %i px on its outline',
  (finish, size, kinds) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')

    svg.innerHTML = stillMarkup({ finish, size })

    const tufts = [...svg.querySelectorAll('marker')].map(({ id }) => id)
    const worn = [...svg.querySelectorAll('[marker-mid^=url]')]

    expect(tufts).toHaveLength(kinds)
    expect(count(svg, '[data-b=fringe], [data-b=wisp]')).toBe(0)

    for (const place of ['marker-mid', 'marker-end']) {
      expect(worn.map((part) => part.getAttribute(place))).toEqual(
        tufts.map((id) => `url(#${id})`),
      )
    }
  },
)

test('Should not repeat the hair of a bot that moves, which is slow', () => {
  for (const finish of CATALOG.finish) {
    expect(count(draw({ finish }), 'marker')).toBe(0)
  }
})

test('Should not take the pointer beyond the body of a plush bot', () => {
  const fur = draw({ finish: 'plush' }, { glow: 1 }).querySelector('[mask]')!
  const touchable = fur.querySelectorAll('[pointer-events=auto]')

  expect(fur.getAttribute('pointer-events')).toBe('none')
  expect(touchable).toHaveLength(1)
  expect(touchable[0]!.innerHTML).toMatch(/^<rect [^<]*data-b="fabric"/)
  expect(count(touchable[0]!, '*')).toBe(1)
})

test.each(['plush', 'fuzz'] as const)(
  'Should leave the outline of a still %s bot open for the hair on it',
  (finish) => {
    const [furry, bare] = [finish, 'matte' as const].map((name) => {
      return /-p"[^>]* d="([^"]+)"/.exec(stillMarkup({ finish: name }))![1]
    })

    expect(furry).not.toContain('Z')
    expect(bare).toMatch(/Z$/)
  },
)

test.each([
  ['crochet', '[clip-path]', '[data-b=strand], [data-b=fibre]'],
  ['fuzz', '[mask]', '[data-b^=coat] use'],
] as const)(
  'Should cut %s to the body and leave the eyes above it',
  (finish, cut, surface) => {
    const svg = draw({ finish, color: ['mint', 'teal'] })
    const body = svg.querySelector(cut)!

    expect(count(body, surface)).toBeGreaterThan(1)
    expect(count(body, '[data-b=eyeL], [data-b=eyeR]')).toBe(0)
    expect(count(svg, '[data-b=shade] [data-b=eyeL]')).toBe(1)
    expect(count(svg, '[data-b=wisps], [data-b=streak]')).toBe(0)
  },
)

test('Should centre the fluff on a shape with one long arm', () => {
  const shape = defineShape({
    parts: [
      [0, 0, 25],
      [280, 280, 3],
    ],
    softness: 1,
  })
  const { skin, pelt } = frameOf(
    { shape, finish: 'fuzz' },
    { yaw: 0, pitch: 0 },
  )
  const edge = boxOf(spotsOf(String(skin!.d)))
  const [x, y] = spotsOf(String(pelt!.transform))[0]!

  expect(Math.abs(x - edge.x)).toBeLessThan(3)
  expect(Math.abs(y - edge.y)).toBeLessThan(3)
})

test('Should sink the eyes into the fur', () => {
  const svg = draw({ finish: 'plush' })
  const [hollow, eyes] = svg.querySelectorAll('[data-b=eyeL]')
  const around = hollow!.closest('[data-b=shade]')!

  expect(hollow!.getAttribute('d')).toBe(eyes!.getAttribute('d'))
  expect(around.getAttribute('fill-opacity')).toBe('0')
  expect(around.getAttribute('stroke')).toMatch(/^#/)
  expect(eyes!.closest('[data-b=shade]')).toBe(null)
  expect(count(svg, '[data-b=sparks]')).toBe(1)
})

test('Should turn the fur with the body and slide it with the face', () => {
  const [x, y] = coatAt({})
  const [right, down] = coatAt({ yaw: 0.6, pitch: -0.3 })
  const [farthest] = coatAt({ yaw: Math.PI / 2 })
  const { pelt } = frameOf(PLUSH, { tilt: 16, squash: 0.15 })

  expect(right).toBeGreaterThan(x + 5)
  expect(down).toBeGreaterThan(y + 5)
  expect(farthest).toBeGreaterThan(20)
  expect(farthest).toBeLessThan(22)
  expect(pelt!.transform).toContain('rotate(16)')
  expect(pelt!.transform).toMatch(/scale\(1\.\d+ 0\.\d+\)/)
})

test('Should keep the fur under the face while the body rolls', () => {
  const [x, y] = coatAt({ yaw: 0.6 })
  const [rolledX, rolledY] = coatAt({ yaw: 0.6, roll: Math.PI / 2 })

  expect(rolledX).toBeCloseTo(y, 1)
  expect(rolledY).toBeCloseTo(-x, 1)
})

test('Should take the front of the fur farther than the edge', () => {
  const ways = [0, 1, 2].map((patch) => {
    return coatAt({ yaw: 0.6 }, patch)[0] - coatAt({}, patch)[0]
  })
  const [still, turned] = [{}, { yaw: 0.6 }].map((pose) => {
    const spots = spotsOf(String(frameOf(PLUSH, pose).skin!.d))

    return spots.reduce((top, spot) => (spot[1] < top[1] ? spot : top))[0]
  })

  expect(ways[0]).toBeGreaterThan(2)
  expect(ways[1]).toBeGreaterThan(ways[0]! + 2)
  expect(ways[2]).toBeGreaterThan(ways[1]! + 2)
  expect(turned).not.toBeCloseTo(still!, 0)
})

test('Should let loose hair stay behind the body', () => {
  const { wisps, skin } = frameOf(PLUSH, {}, { lag: [1.5, -0.5] })

  expect(wisps!.transform).toBe('translate(1.5 -0.5)')
  expect(skin).toEqual(frameOf(PLUSH).skin)
})

test('Should give small plush bots less hair to draw', () => {
  const [large, small] = [48, 24].map((size) => draw({ ...PLUSH, size }))
  const hairIn = (svg: Element) => count(svg, '[data-b^=coat] use')

  expect(hairIn(small!)).toBeGreaterThan(0)
  expect(hairIn(small!)).toBeLessThan(hairIn(large!))
  expect(count(small!, '[data-b=wisps]')).toBe(0)
  expect(small!.outerHTML.length).toBeLessThan(large!.outerHTML.length * 0.7)
})

test('Should draw nothing but an outline and two eyes in line', () => {
  const svg = draw({ finish: 'line' })
  const body = svg.querySelector('[data-b=skin]')!

  expect(count(svg, 'path')).toBe(3)
  expect(body.getAttribute('fill')).toBe('none')
  expect(body.getAttribute('stroke')).toBe('url(#id-b)')
})

test.each([
  ['gloss', 2],
  ['plush', 1],
  ['crochet', 1],
  ['fuzz', 1],
] as const)(
  'Should skip the expensive filters on small %s bots',
  (finish, filters) => {
    const small = draw({ finish, size: 24 })

    expect(count(draw({ finish, size: 48 }), 'filter')).toBe(filters)
    expect(count(small, 'filter')).toBe(0)
    expect(small.innerHTML).not.toContain('filter=')
  },
)

test('Should make room for the shadow only when there is one', () => {
  expect(count(draw({}), '[data-b=shadow]')).toBe(0)
  expect(count(draw({ shadow: true }), 'g > [data-b=shadow]')).toBe(1)
})

test('Should shrink and fade the shadow as the bot jumps', () => {
  const ground = frameOf({ shadow: true }).shadow!
  const air = frameOf({ shadow: true }, { y: -20 }).shadow!

  expect(air.rx).toBeLessThan(Number(ground.rx))
  expect(air['fill-opacity']).toBeLessThan(Number(ground['fill-opacity']))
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

  expect(start!['fill-opacity']).toBe(0)
  expect(middle!['fill-opacity']).toBeGreaterThan(0)
  expect(later!.transform).not.toBe(middle!.transform)
  expect(end!['fill-opacity']).toBe(0)
})
