import { clamp, round } from '../core/geometry.ts'
import type { Point } from '../core/types.ts'
import type { Pose } from '../motion/pose.ts'
import type { Ellipse } from './eyes.ts'
import type { Rig } from './rig.ts'

/** Leave room below the body for the shadow. */
export const INSET: Point = [6, 1]
export const SCALE = 0.88
const GAP = 7

export interface Shadow extends Ellipse {
  readonly opacity: number
}

export const shadowOf = ({ figure }: Rig, pose: Pose): Shadow => {
  const near = clamp(1 + (pose.y + pose.float) / 60, 0.3, 1.1)

  return {
    cx: round(50 + figure.shift[0] + pose.x),
    cy: round(50 + figure.shift[1] + figure.floor + GAP),
    rx: round(figure.size * 0.7 * near * pose.puff * (1 + pose.squash * 0.5)),
    ry: 4.4,
    opacity: round(near * 0.55),
  }
}
