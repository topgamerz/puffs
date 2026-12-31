import { lerp } from '../core/geometry.ts'
import type { Eyes } from '../core/traits.ts'
import type { Point } from '../core/types.ts'
import type { Pose } from '../motion/pose.ts'
import type { Gaze, Outline } from '../render/eyes.ts'
import { gazeOf } from '../render/eyes.ts'
import type { Glyph } from '../render/glyphs.ts'

/** The eyes that a bot is about to have. */
export interface Goal {
  readonly gaze: Gaze
  readonly shape: readonly number[]
}

const SHAPED_BY = ['open', 'wink', 'wide', 'slant', 'arc'] as const
/** What is left when nobody can tell that there is something left. */
const DONE = 0.001
const WIDER = 0.14
const SHUT = 0.86

/** Eyes keep their shape most of the time. Then the goal stays the same. */
export const goalOf = (
  goal: Goal | undefined,
  eyes: Eyes,
  pose: Pose,
  time: number,
  glyph?: Glyph,
): Goal => {
  const shape = SHAPED_BY.map((channel) => pose[channel])
  const isSame =
    glyph !== 'swirl' &&
    goal?.shape.every((value, index) => {
      return Math.abs(value - shape[index]!) < DONE
    })

  return isSame ? goal! : { shape, gaze: gazeOf(eyes, pose, time, glyph) }
}

const approach = (from: Outline, to: Outline, amount: number): Outline => {
  if (from === to) return to

  let left = 0
  const outline = from.map(([x, y], index): Point => {
    const [goalX, goalY] = to[index]!

    left = Math.max(left, Math.abs(goalX - x), Math.abs(goalY - y))

    return [lerp(x, goalX, amount), lerp(y, goalY, amount)]
  })

  return left < DONE ? to : outline
}

const shut = (outline: Outline, lid: number): Outline => {
  return outline.map(([x, y]) => [x * (1 + lid * WIDER), y * (1 - lid * SHUT)])
}

/** Every eye has as many points, so any pair can turn into any other. */
export const chaseGaze = (from: Gaze, to: Gaze, amount: number): Gaze => {
  return [approach(from[0], to[0], amount), approach(from[1], to[1], amount)]
}

/** `lid` goes from 0, wide open, to 1, shut. */
export const blinking = (gaze: Gaze, lid: number): Gaze => {
  return lid ? [shut(gaze[0], lid), shut(gaze[1], lid)] : gaze
}
