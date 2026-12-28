import { expect, test } from 'vitest'
import { TAU, blob } from '../../src/core/geometry.ts'
import type { Point } from '../../src/core/types.ts'
import {
  middleOf,
  mixOutlines,
  pathOf,
  readFrom,
} from '../../src/film/outline.ts'
import type { Outline } from '../../src/render/eyes.ts'
import { spotsOf } from '../helpers.ts'
import { spotsIn } from './player.ts'

const SQUARE: Outline = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
]

const wheel = (turn: number, bump = 0): Outline => {
  return Array.from({ length: 12 }, (_, index): Point => {
    const angle = (index / 12) * TAU + turn
    const radius = 40 + (index % 3 ? 0 : bump)

    return [50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius]
  })
}

test('Should find the middle of an outline', () => {
  expect(middleOf(SQUARE)).toEqual([5, 5])
})

test('Should mix two outlines point by point', () => {
  const moved = SQUARE.map(([x, y]): Point => [x + 4, y])

  expect(middleOf(mixOutlines(SQUARE, moved, 0.25))).toEqual([6, 5])
})

test('Should read an outline from any of its points', () => {
  expect(readFrom(SQUARE, 0)).toEqual(SQUARE)
  expect(readFrom(SQUARE, 1)).toEqual([...SQUARE.slice(1), SQUARE[0]])
})

test('Should draw the same curve as the engine in less space', () => {
  const outline = wheel(0.3, 6)
  const path = pathOf(outline)
  const stops = spotsOf(blob(outline)).filter((_, index) => index !== 1)
  const strays = spotsIn(path).map(([x, y], index) => {
    return Math.hypot(x - stops[index]![0], y - stops[index]![1])
  })

  expect(strays).toHaveLength(13)
  expect(Math.max(...strays)).toBeLessThan(0.02)
  expect(path.length).toBeLessThan(blob(outline).length)
})
