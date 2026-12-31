import { lerp, TAU } from '../core/geometry.ts'
import { middleOf } from '../core/matrix.ts'
import type { Point } from '../core/types.ts'
import type { Outline } from '../render/eyes.ts'
import { closeLoop } from './loop.ts'
import type { Movement, Placement } from './movement.ts'
import { movementOf } from './movement.ts'
import { mixOutlines, readFrom } from './outline.ts'
import { startOf } from './start.ts'

const mixPoints = ([x, y]: Point, to: Point, amount: number): Point => {
  return [lerp(x, to[0], amount), lerp(y, to[1], amount)]
}

/** Gets to its place by the shortest turn. */
const mixPlacements = (
  from: Placement,
  to: Placement,
  amount: number,
): Placement => {
  const laps = Math.round((from.turn - to.turn) / TAU) * TAU

  return {
    move: mixPoints(from.move, to.move, amount),
    turn: lerp(from.turn - laps, to.turn, amount),
    skew: lerp(from.skew, to.skew, amount),
    stretch: mixPoints(from.stretch, to.stretch, amount),
  }
}

/** What is hidden waits where it was, too small to be seen. */
const shownOf = (outlines: readonly (Outline | '')[]): Outline[] => {
  let shown = outlines.find(Boolean) as Outline

  return outlines.map((outline) => {
    const middle = middleOf(shown)

    shown = outline || shown.map((): Point => middle)

    return shown
  })
}

/**
 * How an outline moves in a loop. The frames after the last one close it. A
 * body that rolls ends up looking the same, but with its points elsewhere.
 */
export const movementLoop = (
  outlines: readonly (Outline | '')[],
  last: number,
  rolls: boolean,
): Movement => {
  const shown = shownOf(outlines)
  const start = rolls ? startOf(shown[last]!, shown[0]!) : 0
  const tail = shown.slice(last).map((outline) => readFrom(outline, start))
  const end = last + 1
  const { placements, shapes } = movementOf([...shown.slice(0, end), ...tail])

  return {
    placements: closeLoop(
      placements.slice(0, end),
      placements.slice(end),
      mixPlacements,
    ),
    shapes:
      shapes.length > 1
        ? closeLoop(shapes.slice(0, end), shapes.slice(end), mixOutlines)
        : shapes,
  }
}
