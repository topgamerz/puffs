import { lerp } from '../core/geometry.ts'
import type { Point } from '../core/types.ts'
import type { Gaze, Outline } from '../render/eyes.ts'

const WIDER = 0.14
const SHUT = 0.86

const approach = (from: Outline, to: Outline, amount: number): Outline => {
  return from.map(([x, y], index): Point => {
    const [goalX, goalY] = to[index]!

    return [lerp(x, goalX, amount), lerp(y, goalY, amount)]
  })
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
