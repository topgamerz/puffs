// @vitest-environment node
import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { unit } from '../../src/core/hash.ts'
import { defineShape, defineState } from '../../src/index.ts'
import type { BotijoOptions } from '../../src/options.ts'
import { botijoUrl } from '../../src/server/index.ts'
import { optionsIn } from '../../src/server/params.ts'

const NAMES = [
  '',
  '.',
  '..',
  'ada',
  'ada.svg',
  '.svg',
  'a/b\\c',
  'Ada Lovelace',
  'José Ñandú',
  '🦊 fox',
  'ada@lovelace.dev',
  '100%',
  '%2e%2e',
  '?state=sad#top',
  "it's (not) *fine*!",
  'a+b&c=d',
  '\n\t',
  '7f3c9a52-1d0b-4a6e-9f0e-3b1f0c9d2e11',
]

const read = (address: string): BotijoOptions => {
  return optionsIn(new URL(address, 'https://me.dev'))
}

/** Options that change from one seed to another, always the same ones. */
const randomOptions = (seed: number): BotijoOptions => {
  const roll = (key: string) => unit(String(seed), key)
  const one = <T>(key: string, values: readonly T[]): T => {
    return values[Math.floor(roll(key) * values.length)]!
  }
  const maybe = <T>(key: string, value: T): T | undefined => {
    return roll(`${key}?`) > 0.5 ? value : undefined
  }
  const tint = one('tint', [...CATALOG.color, '#0af', '#ff8800'] as const)
  const shade = one('shade', CATALOG.color)

  return {
    name: one('name', NAMES),
    state: maybe('state', one('state', CATALOG.state)),
    shape: maybe('shape', one('shape', CATALOG.shape)),
    color: maybe('color', roll('two') > 0.5 ? tint : [tint, shade]),
    eyes: maybe('eyes', one('eyes', CATALOG.eyes)),
    finish: maybe('finish', one('finish', CATALOG.finish)),
    badge: maybe('badge', one('badge', CATALOG.badge)),
    badgeCorner: maybe('badgeCorner', one('corner', CATALOG.badgeCorner)),
    badgeColor: maybe('badgeColor', tint),
    shadow: roll('shadow') > 0.5,
    size: maybe('size', Math.ceil(roll('size') * 512)),
    animate: roll('animate') > 0.5,
    speed: maybe('speed', roll('speed') * 4),
    level: maybe('level', roll('level')),
    lookAt: maybe('lookAt', { x: roll('x') * 900 - 400, y: roll('y') * 1e-9 }),
    label: maybe('label', one('label', NAMES.filter(Boolean))),
  }
}

test('Should write a short address that anybody can read', () => {
  expect(botijoUrl('/botijo', { name: 'ada' })).toBe('/botijo/ada')
  expect(
    botijoUrl('https://me.dev/botijo/', {
      name: 'ada',
      state: 'love',
      color: ['sky', '#ff8800'],
      shadow: true,
      animate: true,
      lookAt: { x: 10, y: 20 },
    }),
  ).toBe(
    'https://me.dev/botijo/ada?state=love&color=sky,ff8800&shadow&animate&lookAt=10,20',
  )
})

test('Should bring any name back as it was', () => {
  const names = NAMES.map((name) => read(botijoUrl('/botijo', { name })).name)

  expect(names).toEqual(NAMES)
})

test('Should be read back as it was written', () => {
  const all = Array.from({ length: 300 }, (_, seed) => randomOptions(seed))

  expect(all.map((options) => read(botijoUrl('/a/b', options)))).toEqual(all)
})

test('Should not break the text it is pasted into', () => {
  const url = botijoUrl('/botijo', { name: '(a) "b" <c> \'d\' [e] *f*' })

  expect(url).not.toMatch(/[()"<>'[\]*\s]/)
})

test('Should leave out what an address cannot say', () => {
  const url = botijoUrl('/botijo', {
    name: 'ada',
    state: defineState({ tint: ['#123456', 1] }),
    shape: defineShape({ parts: [[0, 0, 10]] }),
    size: '3em',
    animate: 'hover',
    follow: true,
    interactive: true,
    lookAt: null,
    label: '',
  })

  expect(url).toBe('/botijo/ada')
})

test('Should write what a function is worth right now', () => {
  expect(
    botijoUrl('/botijo', { level: () => 0.5, lookAt: () => ({ x: 1, y: 2 }) }),
  ).toBe('/botijo/.svg?level=0.5&lookAt=1,2')
})

test('Should survive half a character', () => {
  expect(botijoUrl('/botijo', { name: 'a\uD800' })).toBe('/botijo/a%EF%BF%BD')
})

test('Should take null as a missing option', () => {
  const nothing = { name: null, color: null, size: null, lookAt: null }

  expect(botijoUrl('/botijo', nothing as unknown as BotijoOptions)).toBe(
    '/botijo/.svg',
  )
})
