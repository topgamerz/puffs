import { Resvg } from '@resvg/resvg-js'
import { expect, test } from 'vitest'
import type { Badge, BotijoOptions, Finish, Point } from '../../src/index.ts'
import { CATALOG, poseOf, recordBotijo, renderBotijo } from '../../src/index.ts'
import { numbersOf } from '../helpers.ts'

const bot = {
  name: 'ada',
  shape: 'circle',
  color: 'mint',
  badge: 'dot',
  size: 400,
} as const

/** Read a pixel in the pin's own coordinates, including on an extended canvas. */
const draw = (finish: Finish, badge: Badge = 'dot') => {
  const options = { ...bot, finish, badge }
  const svg = renderBotijo(options)
  const [x, y, side] = numbersOf(/viewBox="([^"]+)"/.exec(svg)![1]!)
  const { pixels, width } = new Resvg(svg).render()
  const {
    center: [cx, cy],
    radius,
    gap,
  } = poseOf(options).badge!
  const at = (a: number, b: number, channel: number): number => {
    const col = Math.floor(((cx + a - x!) * width) / side!)
    const row = Math.floor(((cy + b - y!) * width) / side!)

    return pixels[(row * width + col) * 4 + channel]!
  }
  return { at, radius, gap }
}

test('Should leave open space around the check and between the parts of the exclamation', () => {
  const check = draw('flat', 'success')
  const bang = draw('flat', 'exclamation')

  // Above the shoulder of the check there used to be a solid disc.
  expect(check.at(0, -9, 3)).toBe(0)
  expect(check.at(9, -9, 3)).toBe(255)
  // The stem and its dot use the same dye. The gap reaches the background.
  expect(bang.at(2, -8, 3)).toBe(255)
  expect(bang.at(-2, 5.5, 3)).toBe(0)
  for (const channel of [0, 1, 2]) {
    expect(bang.at(2, -8, channel)).toBe(bang.at(-3.6, 11, channel))
  }
})

test('Should cut the badge out of the body on any background', () => {
  for (const finish of ['line', 'flat'] as const) {
    const { at, radius, gap } = draw(finish)
    const inside = (distance: number): number =>
      at(-distance / Math.SQRT2, distance / Math.SQRT2, 3)
    expect(inside(3.5)).toBe(finish === 'flat' ? 255 : 0)
    expect(inside(radius - 0.6)).toBe(255)
    expect(inside(radius + gap + 0.4)).toBe(finish === 'flat' ? 255 : 0)
  }
  const { at, radius, gap } = draw('flat')
  const slit = (radius + gap / 2) / Math.SQRT2
  expect(at(-slit, slit, 3)).toBe(0)
})

test('Should give a dot the same polish, opacity and threads as the body', () => {
  const shine = draw('gloss')
  const matte = draw('matte')
  const glass = draw('glass')
  expect(glass.at(3, 0, 3)).toBeLessThan(240)
  expect(shine.at(3, 0, 3)).toBe(255)
  expect(shine.at(-4.5, -5.5, 1)).toBeGreaterThan(matte.at(-4.5, -5.5, 1) + 20)

  // The middle of a smooth dot changes gradually. Stitches and hairs
  // give neighbouring pixels much larger differences in brightness.
  const relief = ({ at }: ReturnType<typeof draw>): number => {
    let total = 0
    for (let y = -4; y <= 4; y += 0.25) {
      for (let x = -4; x <= 4; x += 0.25)
        total += Math.abs(at(x + 0.25, y, 1) - at(x, y, 1))
    }
    return total
  }
  const plain = relief(matte)
  for (const finish of ['plush', 'crochet', 'fuzz'] as const) {
    expect(relief(draw(finish))).toBeGreaterThan(2 * plain)
  }
})

test.each(CATALOG.finish)(
  'Should dye a %s badge independently of body colour and state tint',
  (finish) => {
    const options = {
      ...bot,
      finish,
      badge: 'warning',
      badgeColor: '#713ace',
    } as const
    const pin = poseOf(options).badge!
    const changed = poseOf({
      ...options,
      color: ['honey', 'cherry'],
      state: 'offline',
    }).badge!
    expect(pin.color).toBe('#713ace')
    expect(pin.colors).toEqual(changed.colors)
    expect(pin.colors.paint).toEqual([pin.color, pin.color])
    expect(pin.colors.ink).toBe(pin.ink)
    expect(pin.borderWidth > 0).toBe(finish === 'line')

    expect(pin.ink).toBe(pin.colors.base)
    expect(pin.gap > 0).toBe(finish === 'line' || finish === 'flat')
  },
)

test('Should let a renderer distinguish signs even when they all use one dye', () => {
  const shapes = new Set<string>()
  for (const badge of CATALOG.badge.filter((kind) => kind !== 'none')) {
    const pin = poseOf({ badge, badgeColor: 'cherry' }).badge!
    const [cx, cy] = pin.center
    const outline = pin.outline.map(([x, y]): Point => [x - cx, y - cy])
    const radius = Math.max(
      ...outline.map(([x, y]) => Math.hypot(x, y)),
      ...pin.strokes
        .flat()
        .map(([x, y]) => Math.hypot(x - cx, y - cy) + pin.strokeWidth / 2),
    )
    expect(outline.length).toBeGreaterThan(3)
    expect(radius).toBeCloseTo(pin.radius)
    shapes.add(
      JSON.stringify(outline.map(([x, y]) => [Math.round(x), Math.round(y)])),
    )
  }
  expect(shapes.size).toBe(7)
})

test('Should keep the flat sign in its corner when a film is rendered as a bitmap', () => {
  const options: BotijoOptions = {
    ...bot,
    badge: 'question',
    finish: 'flat',
    badgeColor: 'cherry',
    size: 160,
  }
  for (const svg of [renderBotijo(options), recordBotijo(options)]) {
    const { pixels, width, height } = new Resvg(svg).render()
    let red = 0
    let outside = 0
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = (y * width + x) * 4
        if (pixels[p]! > 200 && pixels[p + 1]! < 100) {
          red++
          if (x <= width / 2 || y >= height / 2) outside++
        }
      }
    }
    expect(outside).toBe(0)
    expect(red).toBeGreaterThan(width * height * 0.03)
  }
})
