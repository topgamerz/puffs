import {
  carry,
  fitOf,
  middleOf,
  ORIGIN,
  SAME,
  spreadOf,
} from '../core/matrix.ts'
import type { Outline } from '../render/eyes.ts'
import { readFrom } from './outline.ts'

const ALIKE = 0.25

/** How far the points of two outlines are, on average and squared. */
const distanceOf = (from: Outline, to: Outline): number => {
  return (
    from.reduce((sum, [x, y], index) => {
      const [toX, toY] = to[index]!

      return sum + (x - toX) ** 2 + (y - toY) ** 2
    }, 0) / from.length
  )
}

/**
 * The point where an outline has to start to match another one. A body that
 * rolls ends up looking the same, but with its points somewhere else. If it
 * would not look the same it has not rolled, and every point is in its place.
 */
export const startOf = (outline: Outline, goal: Outline): number => {
  const shape = carry(SAME, goal, middleOf(goal))
  const spread = spreadOf(shape, ORIGIN)
  const middle = middleOf(outline)
  const centred = carry(SAME, outline, middle)
  const tries = outline.map((_, start) => {
    const read = readFrom(centred, start)
    const placed = carry(fitOf(shape, spread, read, ORIGIN), shape, ORIGIN)

    return [distanceOf(placed, read), distanceOf(shape, read)] as const
  })
  const [stray] = tries[0]!
  const distances = tries.map(([each, distance]) => {
    return each > stray + ALIKE ? Infinity : distance
  })

  return distances.indexOf(Math.min(...distances))
}
