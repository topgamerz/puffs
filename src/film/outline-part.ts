import type { Outline } from '../render/eyes.ts'
import type { Movement } from './movement.ts'
import { BEND } from './movement.ts'
import { pathOf } from './outline.ts'
import type { Part } from './part.ts'
import { join } from './part.ts'
import type { Loop, Track } from './track.ts'
import { animationOf } from './track.ts'
import { BACK, THERE, transformPart } from './transforms.ts'

const SLIP = 0.07
const DIM = 0.5

const reachOf = ([shape]: readonly Outline[]): number => {
  return Math.max(...shape!.map(([x, y]) => Math.hypot(x, y)))
}

/** The shape of an outline, which never changes if it can be helped. */
export const shapePart = (
  { shapes }: Movement,
  loop: Loop,
  close?: string,
  tolerance = BEND,
): Part => {
  const bend: Track = {
    attribute: 'd',
    numbers: shapes.map((points) => points.flat()),
    tolerance,
    write: (frame) => pathOf(shapes[frame]!, close),
  }

  return {
    attrs: { d: pathOf(shapes[0]!, close) },
    animations: shapes.length > 1 ? animationOf(bend, loop) : '',
  }
}

/** Takes a shape to its place. */
export const placePart = (
  { shapes, placements }: Movement,
  loop: Loop,
): Part => {
  return transformPart(
    {
      attribute: 'transform',
      steps: THERE,
      placements,
      slip: SLIP,
      reach: reachOf(shapes),
    },
    loop,
  )
}

/** An outline, as a shape and where it goes. */
export const outlinePart = (movement: Movement, loop: Loop): Part => {
  return join([placePart(movement, loop), shapePart(movement, loop)])
}

/** Keeps something where it was, however the shape that carries it moves. */
export const anchorPart = (
  attribute: 'transform' | 'gradientTransform',
  { shapes, placements }: Movement,
  loop: Loop,
): Part => {
  return transformPart(
    { attribute, steps: BACK, placements, slip: DIM, reach: reachOf(shapes) },
    loop,
  )
}
