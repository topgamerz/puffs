import { expect, test } from 'vitest'
import type { Point } from '../../src/core/types.ts'
import type { Movement, Placement } from '../../src/film/movement.ts'
import { anchorPart, outlinePart } from '../../src/film/outline-part.ts'
import type { Outline } from '../../src/render/eyes.ts'

const LOOP = { seconds: 1, times: [0, 0.5, 1] }
const SQUARE: Outline = [
  [-10, -10],
  [10, -10],
  [10, 10],
  [-10, 10],
]
const REST: Placement = { move: [50, 50], turn: 0, skew: 0, stretch: [1, 1] }

const movement = (
  places: readonly Partial<Placement>[],
  shapes: readonly Outline[] = [SQUARE],
): Movement => {
  return { shapes, placements: places.map((place) => ({ ...REST, ...place })) }
}

const typesIn = (markup: string): string[] => {
  return [...markup.matchAll(/type="(\w+)"/g)].map(([, type]) => type!)
}

test('Should not animate an outline that stays still', () => {
  const { attrs, animations } = outlinePart(movement([{}, {}, {}]), LOOP)

  expect(attrs.transform).toBe('translate(50 50)')
  expect(attrs.d).toMatch(/^M-10 0q/)
  expect(animations).toBe('')
})

test('Should only animate the transforms that change', () => {
  const turning = movement([{}, { turn: 1 }, {}])
  const leaning = movement([{ skew: 0.3 }, { stretch: [1.2, 0.8] }, {}])

  expect(typesIn(outlinePart(turning, LOOP).animations)).toEqual([
    'translate',
    'rotate',
  ])
  expect(typesIn(outlinePart(leaning, LOOP).animations)).toEqual([
    'translate',
    'skewX',
    'scale',
  ])
})

test('Should draw the first frame without any animation', () => {
  const turned = movement([{ turn: Math.PI / 2 }, {}, { turn: Math.PI / 2 }])

  expect(outlinePart(turned, LOOP).attrs.transform).toBe(
    'translate(50 50)rotate(90)',
  )
})

test('Should bend an outline in its place', () => {
  const round = SQUARE.map(([x, y]): Point => [x * 0.7, y])
  const bending = movement([{}, {}, {}], [SQUARE, round, SQUARE])
  const { animations } = outlinePart(bending, LOOP)

  expect(typesIn(animations)).toEqual([])
  expect(animations).toContain('attributeName="d"')
})

test('Should undo each step of a body, from the last to the first', () => {
  const { animations } = anchorPart(
    'gradientTransform',
    movement([{}, { turn: 1, skew: 0.3, stretch: [0.5, 0.8] }, {}]),
    LOOP,
  )

  expect(typesIn(animations)).toEqual(['scale', 'skewX', 'rotate', 'translate'])
  expect(animations).toContain('values="1 1;2 1.25;1 1"')
})

test('Should not lose the light of a body that shrinks to nothing', () => {
  const { animations } = anchorPart(
    'gradientTransform',
    movement([{}, { stretch: [0, 0] }, { stretch: [0.5, 0.5] }]),
    LOOP,
  )

  expect(animations).not.toMatch(/NaN|Infinity/)
})

test('Should keep the light where it was while the body turns', () => {
  const { attrs, animations } = anchorPart(
    'gradientTransform',
    movement([{ turn: 0 }, { turn: Math.PI }, { turn: Math.PI }]),
    LOOP,
  )

  expect(attrs.gradientTransform).toBe('rotate(0)translate(-50 -50)')
  expect(typesIn(animations)).toEqual(['rotate', 'translate'])
  expect(animations).toContain('values="0;-180;-180"')
  expect(
    anchorPart('gradientTransform', movement([{}, {}, {}]), LOOP).animations,
  ).toBe('')
})
