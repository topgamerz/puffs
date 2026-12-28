import { expect, test } from 'vitest'
import { hash, pick } from '../../src/core/hash.ts'
import { WEIGHTS, traitsOf } from '../../src/core/traits.ts'

test('Should never change the bot behind a name', () => {
  expect(traitsOf('ada')).toMatchObject({
    shape: 'circle',
    color: 'mint',
    eyes: 'block',
  })
  expect(traitsOf('grace')).toMatchObject({
    shape: 'hexagon',
    color: 'tangerine',
    eyes: 'pill',
  })
})

test('Should give a whole crowd the same bots as ever', () => {
  const crowd = Array.from({ length: 1000 }, (_, index) => {
    const { shape, color, eyes, gap, side } = traitsOf(`someone-${index}`)

    return [shape, color, eyes, gap.toFixed(6), side.toFixed(6)].join()
  })

  expect(hash(crowd.join())).toBe(4217296648)
})

test('Should not pick a value that weighs nothing', () => {
  const names = Array.from({ length: 200 }, (_, index) => `someone-${index}`)

  for (const weights of [
    { fresh: 0, known: 1 },
    { known: 1, fresh: 0 },
  ]) {
    const picks = names.map((name) => pick(name, 'shape', weights))

    expect(new Set(picks)).toEqual(new Set(['known']))
  }
})

test('Should read equivalent spellings as the same name', () => {
  expect(traitsOf('Jos\u00e9')).toEqual(traitsOf('Jose\u0301'))
})

test('Should reach every shape, colour and pair of eyes', () => {
  const crowd = Array.from({ length: 1500 }, (_, index) => {
    return traitsOf(`someone-${index}`)
  })

  for (const trait of ['shape', 'color', 'eyes'] as const) {
    const seen = new Set<string>(crowd.map((traits) => traits[trait]))
    const likely = Object.entries(WEIGHTS[trait]).filter(([, weight]) => weight)

    expect(seen).toEqual(new Set(likely.map(([value]) => value)))
  }
})

test('Should keep the small differences small', () => {
  for (const name of ['ada', 'grace', 'linus', 'margaret', '']) {
    const { gap, side, phase } = traitsOf(name)

    expect(Math.abs(gap - 1)).toBeLessThanOrEqual(0.16)
    expect(Math.abs(side)).toBeLessThanOrEqual(1)
    expect(phase).toBeGreaterThanOrEqual(0)
    expect(phase).toBeLessThan(1)
  }
})
