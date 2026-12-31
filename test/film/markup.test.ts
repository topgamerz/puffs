import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { frameOf } from '../../src/engine/puppet.ts'
import { filmMarkup } from '../../src/film/markup.ts'
import { record } from '../../src/film/record.ts'
import type { BotijoOptions } from '../../src/options.ts'
import type { Outline } from '../../src/render/eyes.ts'
import type { Frame } from '../../src/render/nodes.ts'
import type { Spot } from '../helpers.ts'
import { createSvg } from '../helpers.ts'
import { lightAt, playAt, readAt } from './player.ts'

const SECONDS = 3
const STEP = 1 / 30
const MOMENTS = [0.7, 1.1, 1.4, 1.9, 2.3, 2.8]
/** Where the gradients of a body begin. */
const LIGHTS: readonly Spot[] = [
  [34, 24],
  [24, 12],
]

interface Shown {
  readonly svg: Element
  /** What the engine drew at each of the moments. */
  readonly truths: readonly Frame<Outline>[]
}

const show = (options: BotijoOptions): Shown => {
  const truths: Frame<Outline>[] = []
  const svg = createSvg()
  const film = record({
    id: 'id',
    options: { name: 'ada', ...options },
    seconds: SECONDS,
    cues: MOMENTS.map((at) => {
      return {
        at: at + STEP,
        run: (puppet) => truths.push(frameOf(puppet, (outline) => outline)),
      }
    }),
  })

  svg.innerHTML = filmMarkup(film)

  return { svg, truths }
}

/** Where the curves of an outline end. */
const stopsOf = (outline: Outline): Spot[] => {
  return outline.map(([x, y], index) => {
    const [nextX, nextY] = outline[(index + 1) % outline.length]!

    return [(x + nextX) / 2, (y + nextY) / 2]
  })
}

/** How far the furthest point of a part is from where the engine put it. */
const strayOf = (
  part: Element,
  truths: readonly Frame<Outline>[],
  key: string,
  place = part,
): number => {
  const strays = truths.flatMap((frame, index) => {
    const [, ...spots] = playAt(part, MOMENTS[index]!, place)
    const stops = stopsOf(frame[key]!.d as Outline)

    return spots.map(([x, y], stop) => {
      return Math.hypot(x - stops[stop]![0], y - stops[stop]![1])
    })
  })

  return Math.max(...strays)
}

/** The group that takes the outline of a body to its place. */
const placeIn = (svg: Element) => svg.querySelector('g:has(> [clip-path])')!

test.each(CATALOG.state)('Should move like the engine in %s', (state) => {
  const { svg, truths } = show({ state })
  const outline = svg.querySelector('clipPath path')!
  const bot = placeIn(svg).parentElement!
  const [left, right] = [...bot.querySelectorAll(':scope > path')].slice(-3)

  expect(strayOf(outline, truths, 'skin', placeIn(svg))).toBeLessThan(0.6)
  expect(strayOf(left!, truths, 'eyeL')).toBeLessThan(0.6)
  expect(strayOf(right!, truths, 'eyeR')).toBeLessThan(0.6)
})

test.each(['searching', 'working', 'excited'] as const)(
  'Should move a plush body like the engine in %s',
  (state) => {
    const { svg, truths } = show({ state, finish: 'plush', shape: 'bunny' })
    const outline = svg.querySelector('mask path')!
    const fur = svg.querySelector('[mask]')!

    expect(strayOf(outline, truths, 'skin', fur)).toBeLessThan(0.6)
  },
)

test.each(CATALOG.state)(
  'Should light a body in %s from one place',
  (state) => {
    const { svg } = show({ state })
    const paint = svg.querySelector('[gradientTransform]')!
    const strays = MOMENTS.flatMap((moment) => {
      return LIGHTS.map(([x, y]) => {
        const [toX, toY] = lightAt(paint, placeIn(svg), [x, y], moment)

        return Math.hypot(toX - x, toY - y)
      })
    })

    expect(Math.max(...strays)).toBeLessThan(1.5)
  },
)

test.each(CATALOG.finish)('Should define every id a %s film uses', (finish) => {
  const { svg } = show({ finish, shadow: true, state: 'success' })
  const used = [...svg.innerHTML.matchAll(/(?:url\(|href=")#([^)"]+)/g)]
  const found = used.map(
    ([, id]) => svg.querySelectorAll(`[id="${id}"]`).length,
  )

  expect(used.length).toBeGreaterThan(0)
  expect(found).toEqual(used.map(() => 1))
})

test('Should never leave a trace of how it was made', () => {
  const { svg } = show({ shadow: true })

  expect(svg.innerHTML).not.toMatch(/data-b|undefined|NaN|Infinity/)
})

test('Should leave out whatever is never seen', () => {
  const [resting, thinking] = [
    show({ state: 'idle' }),
    show({ state: 'thinking' }),
  ]

  expect(resting.svg.querySelectorAll('[fill="url(#id-l)"]')).toHaveLength(0)
  expect(thinking.svg.querySelectorAll('[fill="url(#id-l)"]')).toHaveLength(1)
})

test('Should squeeze the shadow of a bot that jumps', () => {
  const { svg, truths } = show({ shadow: true, state: 'waiting' })
  const shadow = svg.querySelector('ellipse')!
  const strays = truths.map((frame, index) => {
    const [width] = readAt(shadow, 'rx', MOMENTS[index]!)

    return Math.abs(width! - Number(frame.shadow!.rx))
  })

  expect(Math.max(...strays)).toBeLessThan(0.5)
})

test('Should be a lot lighter than writing every frame', () => {
  expect(show({ state: 'idle' }).svg.innerHTML.length).toBeLessThan(30_000)
})
