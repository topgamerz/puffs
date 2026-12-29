import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { toOklch, turnBetween } from '../../src/core/color.ts'
import { COLORS } from '../../src/core/colors.ts'
import type { Paint } from '../../src/core/types.ts'
import { mixTones, tonesOf } from '../../src/render/tones.ts'
import { contrast } from '../contrast.ts'

const SKY: Paint = [COLORS.sky, COLORS.sky]
const CHERRY: Paint = [COLORS.cherry, COLORS.cherry]
const SUNSET: Paint = [COLORS.honey, COLORS.rose]

const lightnessOf = (color: string): number => toOklch(color)[0]

test.each(CATALOG.color)('Should light %s from one side', (color) => {
  const hex = COLORS[color]
  const { lit, base, deep, rim, dark } = tonesOf([hex, hex], 'gloss')

  expect(base).toBe(hex)
  expect(lightnessOf(lit)).toBeGreaterThan(lightnessOf(base))
  expect(lightnessOf(rim)).toBeGreaterThan(lightnessOf(base))
  expect(lightnessOf(deep)).toBeLessThan(lightnessOf(base))
  expect(lightnessOf(dark)).toBeLessThan(lightnessOf(deep))
})

test.each(CATALOG.color)('Should draw eyes that stand out on %s', (color) => {
  for (const finish of ['gloss', 'pearl', 'flat', 'plush'] as const) {
    const hex = COLORS[color]
    const { base, ink } = tonesOf([hex, hex], finish)

    expect(contrast(base, ink)).toBeGreaterThan(4)
  }
})

test('Should go from the first colour to the second', () => {
  const { lit, base, deep } = tonesOf(SUNSET, 'gloss')
  const [, , honey] = toOklch(COLORS.honey)

  expect(toOklch(lit)[2]).toBeCloseTo(honey, 0)
  expect(base).not.toBe(COLORS.honey)
  expect(deep).toBe(COLORS.rose)
})

test('Should leave the colours alone without volume', () => {
  const { lit, deep } = tonesOf(SUNSET, 'flat')

  expect([lit, deep]).toEqual(SUNSET)
})

test('Should turn any colour into a pale one with pearl', () => {
  const { base, lit } = tonesOf([COLORS.ink, COLORS.ink], 'pearl')

  expect(lightnessOf(base)).toBeGreaterThan(0.9)
  expect(lightnessOf(lit)).toBeGreaterThan(0.95)
})

test.each(CATALOG.color)(
  'Should give %s a milky centre and an iridescent rim',
  (color) => {
    const paint: Paint = [COLORS[color], COLORS[color]]
    const { base, rim, deep } = tonesOf(paint, 'pearl')
    const [, chroma, light] = toOklch(rim)
    const [, , shade] = toOklch(deep)

    expect(lightnessOf(base)).toBeGreaterThan(0.9)
    expect(chroma).toBeGreaterThan(0.07)
    expect(Math.abs(turnBetween(light, shade))).toBeGreaterThan(2)
    expect(tonesOf(paint, 'gloss').base).toBe(COLORS[color])
  },
)

test('Should start and end a fade on the real colours', () => {
  const from = tonesOf(SKY, 'gloss')
  const to = tonesOf(CHERRY, 'gloss')

  expect(mixTones(from, to, 0, 'gloss')).toEqual(from)
  expect(mixTones(from, to, 1, 'gloss')).toEqual(to)
})

test('Should fade from one colour to two without a jump', () => {
  const from = tonesOf(SKY, 'gloss')
  const to = tonesOf(SUNSET, 'gloss')
  let previous = from

  for (let step = 1; step <= 100; step++) {
    const next = mixTones(from, to, step / 100, 'gloss')

    for (const tone of ['lit', 'base', 'deep', 'dark'] as const) {
      const leap = lightnessOf(next[tone]) - lightnessOf(previous[tone])

      expect(Math.abs(leap)).toBeLessThan(0.02)
    }

    previous = next
  }
})
