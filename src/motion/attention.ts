import type { Point } from '../core/types.ts'
import type { Pose } from './pose.ts'

const NEAREST = 90
const REACH = 1.4
const YAW = 0.62
const PITCH = 0.5
const OWN = 0.25
const LEAN = 5
const SHIFT = 2.6
const STRETCH = 0.08
const EAGERNESS = 2

/**
 * How much a bot that wide turns to look at something that far from its
 * middle, from -1 to 1 each way. Nothing at all when that is nowhere, such as
 * `NaN` or infinity.
 */
export const attentionOf = (
  width: number,
  across: number,
  down: number,
): Point | undefined => {
  const distance = Math.hypot(across, down)
  const reach = Math.max(NEAREST, width * REACH)
  const turn = Math.tanh(distance / reach) / (distance || 1)

  return distance < Infinity ? [across * turn, down * turn] : undefined
}

/**
 * How big a leap the eyes have ahead to get where the attention is. It grows
 * with the square of the distance, so that small ones hardly count.
 */
export const leapOf = ({ yaw, pitch }: Pose, [x, y]: Point): number => {
  return EAGERNESS * ((x * YAW - yaw) ** 2 + (y * PITCH + pitch) ** 2)
}

/**
 * Turns a pose to where the attention is. The eyes go there and keep a hint of
 * what they were doing, and the body leans after them.
 */
export const attend = (pose: Pose, [x, y]: Point, eyes: Pose = pose): void => {
  pose.yaw = pose.yaw * OWN + x * YAW
  pose.pitch = pose.pitch * OWN - y * PITCH
  pose.tilt += eyes.yaw * LEAN
  pose.x += eyes.yaw * SHIFT
  pose.squash -= eyes.pitch * STRETCH
}
