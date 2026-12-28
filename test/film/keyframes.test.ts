import { expect, test } from 'vitest'
import { keyframesOf } from '../../src/film/keyframes.ts'

const evenly = (count: number): number[] => {
  return Array.from({ length: count }, (_, index) => index / (count - 1))
}

test('Should tell a straight line with its two ends', () => {
  const track = [[0], [1], [2], [3], [4]]

  expect(keyframesOf(track, evenly(5), 0.01)).toEqual([0, 4])
})

test('Should keep the frames where something turns', () => {
  const track = [[0], [5], [10], [5], [0]]

  expect(keyframesOf(track, evenly(5), 0.01)).toEqual([0, 2, 4])
})

test('Should ignore what nobody would notice', () => {
  const track = [[0], [0.1], [0], [-0.1], [0]]

  expect(keyframesOf(track, evenly(5), 0.2)).toEqual([0, 4])
})

test('Should know that frames are not always the same time apart', () => {
  const track = [[0], [1], [4]]

  expect(keyframesOf(track, [0, 0.25, 1], 0.01)).toEqual([0, 2])
  expect(keyframesOf(track, [0, 0.5, 1], 0.01)).toEqual([0, 1, 2])
})

test('Should never draw a line between things of a different kind', () => {
  const track = [[0, 0], [0], [0, 0]]

  expect(keyframesOf(track, evenly(3), 100)).toEqual([0, 1, 2])
})
