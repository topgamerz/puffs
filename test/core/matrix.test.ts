import { expect, test } from 'vitest'
import type { Matrix } from '../../src/core/matrix.ts'
import {
  carry,
  fitOf,
  inverse,
  middleOf,
  multiply,
  sizeOf,
  spreadOf,
} from '../../src/core/matrix.ts'
import type { Point } from '../../src/core/types.ts'
import type { Outline } from '../../src/render/eyes.ts'

const SHAPE: Outline = [
  [-6, -4],
  [6, -5],
  [5, 5],
  [-5, 4],
]
const LEAN: Matrix = [1.2, 0.3, -0.4, 0.9]
const ORIGIN: Point = [0, 0]

const near = (numbers: readonly number[]) => {
  return numbers.map((number) => expect.closeTo(number, 6) as number)
}

test('Should know how much bigger a matrix makes things', () => {
  expect(sizeOf([2, 0, 0, 3])).toBe(6)
  expect(sizeOf([1, 2, 1, 2])).toBe(0)
})

test('Should find the middle of an outline', () => {
  expect(middleOf([...SHAPE, [10, 20]])).toEqual([2, 4])
})

test('Should undo a matrix with its inverse', () => {
  expect(multiply(LEAN, inverse(LEAN))).toEqual(near([1, 0, 0, 1]))
})

test('Should do the second matrix first', () => {
  const [twice] = carry([2, 0, 0, 2], carry(LEAN, SHAPE, ORIGIN), ORIGIN)
  const [once] = carry(multiply([2, 0, 0, 2], LEAN), SHAPE, ORIGIN)

  expect(once).toEqual(near(twice!))
})

test('Should find the matrix that took a shape somewhere', () => {
  const moved = carry(LEAN, SHAPE, ORIGIN).map(([x, y]): Point => {
    return [x + 30, y + 40]
  })

  expect(fitOf(SHAPE, spreadOf(SHAPE, ORIGIN), moved, [30, 40])).toEqual(
    near(LEAN),
  )
})
