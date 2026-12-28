import { TAU } from '../core/geometry.ts'
import type { Point } from '../core/types.ts'
import type { Outline } from '../render/eyes.ts'
import type { Matrix } from './matrix.ts'
import {
  carry,
  fitOf,
  inverse,
  ORIGIN,
  SAME,
  sizeOf,
  spreadOf,
} from './matrix.ts'
import { middleOf } from './outline.ts'

/** What puts a shape in its place, from the last thing done to the first. */
export interface Placement {
  readonly move: Point
  /** In radians. */
  readonly turn: number
  /** Tangent of the angle. */
  readonly skew: number
  readonly stretch: Point
}

/** An outline that moves, told as a shape and where it goes. */
export interface Movement {
  readonly placements: readonly Placement[]
  /** One shape for the whole film, or one for each frame if it bends. */
  readonly shapes: readonly Outline[]
}

/** How much an outline can bend and still pass for a shape that does not. */
export const BEND = 0.2

const TINY = 1e-4

const placementOf = (
  fit: Matrix,
  move: Point,
  before: Placement | undefined,
): Placement => {
  const { turn: last = 0, skew = 0 } = before ?? {}
  const [a, b, c, d] = fit
  const size = sizeOf(fit)

  if (size < TINY) return { move, turn: last, skew, stretch: [0, 0] }

  const turn = Math.atan2(b, a)
  const width = Math.hypot(a, b)

  return {
    move,
    turn: turn + Math.round((last - turn) / TAU) * TAU,
    skew: (a * c + b * d) / size,
    stretch: [width, size / width],
  }
}

const placementsOf = (
  fits: readonly Matrix[],
  middles: readonly Point[],
): Placement[] => {
  const placements: Placement[] = []

  for (const [frame, fit] of fits.entries()) {
    placements.push(placementOf(fit, middles[frame]!, placements.at(-1)))
  }

  return placements
}

const isNear = (
  outline: Outline,
  [middleX, middleY]: Point,
  placed: Outline,
): boolean => {
  return outline.every(([x, y], index) => {
    const [toX, toY] = placed[index]!

    return (x - middleX - toX) ** 2 + (y - middleY - toY) ** 2 <= BEND ** 2
  })
}

/**
 * Tells an outline as a shape that moves, turns, leans and stretches. Hardly
 * anything else happens to a bot, and it takes a fraction of the space.
 */
export const movementOf = (outlines: readonly Outline[]): Movement => {
  const middles = outlines.map(middleOf)
  const spreads = outlines.map((outline, frame) => {
    return spreadOf(outline, middles[frame]!)
  })
  const areas = spreads.map(sizeOf)
  const widest = areas.indexOf(Math.max(...areas))
  const shape = carry(SAME, outlines[widest]!, middles[widest]!)
  const fits = outlines.map((outline, frame) => {
    return fitOf(shape, spreads[widest]!, outline, middles[frame]!)
  })
  const placements = placementsOf(fits, middles)
  const isRigid = outlines.every((outline, frame) => {
    const placed = carry(fits[frame]!, shape, ORIGIN)

    return isNear(outline, middles[frame]!, placed)
  })

  if (isRigid) return { placements, shapes: [shape] }

  return {
    placements,
    shapes: outlines.map((outline, frame) => {
      const fit = fits[frame]!

      return sizeOf(fit) < TINY
        ? shape
        : carry(inverse(fit), outline, middles[frame]!)
    }),
  }
}
