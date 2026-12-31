import { clamp } from '../core/geometry.ts'
import type { Point } from '../core/types.ts'
import type { Pose } from '../motion/pose.ts'
import type { Spring } from '../motion/springs.ts'
import { pull, substeps } from '../motion/springs.ts'
import { GRIP, SWING, slideOf } from '../render/fur.ts'

/** Loose hair, which goes after the body as if a spring tied it. */
export interface Trail {
  /** Where the body was when the hair last moved. */
  readonly root: Point
  /** How far from there its tip is. */
  readonly lag: Point
  readonly speed: Point
}

const HAIR: Spring = [240, 11]

/** Where hair grows, once the body has moved and the face has turned. */
const rootOf = (pose: Pose, room: number): Point => {
  const [right, down] = slideOf(pose, room)

  return [pose.x + right * GRIP, pose.y + pose.float + down * GRIP]
}

/** Hair that has nothing to go after. */
export const settle = (pose: Pose, room: number): Trail => {
  return { root: rootOf(pose, room), lag: [0, 0], speed: [0, 0] }
}

export const follow = (
  { root, lag, speed }: Trail,
  pose: Pose,
  room: number,
  seconds: number,
): Trail => {
  const next = rootOf(pose, room)
  const count = substeps(seconds)
  const slice = seconds / count
  const tip: [number, number] = [0, 0]
  const pace: [number, number] = [0, 0]

  for (const axis of [0, 1] as const) {
    let at = root[axis] + lag[axis] - next[axis]
    let going = speed[axis]

    for (let index = 0; index < count; index++) {
      going = pull(at, going, 0, HAIR, slice)
      at += going * slice
    }

    tip[axis] = clamp(at, -SWING, SWING)
    pace[axis] = going
  }

  return { root: next, lag: tip, speed: pace }
}
