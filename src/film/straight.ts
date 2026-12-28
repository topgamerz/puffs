import { lerp } from '../core/geometry.ts'
import type { Puppet } from '../engine/posture.ts'
import type { Channel, Pose } from '../motion/pose.ts'

/** How far a unit of each channel takes the drawing, more or less. */
const REACHES: Readonly<Pose> = {
  x: 1,
  y: 1,
  float: 1,
  tilt: 0.7,
  roll: 40,
  squash: 30,
  puff: 40,
  sag: 8,
  melt: 8,
  ripple: 2.5,
  sway: 2,
  yaw: 35,
  pitch: 35,
  open: 7,
  wink: 7,
  wide: 6,
  slant: 5,
  arc: 5,
  grow: 8,
  glint: 2,
  glow: 3,
}

const LID = 6
const TOLERANCE = 0.08

const isNear = (
  from: number,
  at: number,
  to: number,
  amount: number,
  reach: number,
): boolean => {
  return Math.abs(at - lerp(from, to, amount)) * reach < TOLERANCE
}

/** Whether a bot becomes someone else, or whirls around itself. */
const isBusy = (from: Puppet, to: Puppet): boolean => {
  return (
    from.tones !== to.tones ||
    from.form.figure !== to.form.figure ||
    from.acts.length !== to.acts.length ||
    to.acts.some(({ spec }) => spec.spins || spec.flips)
  )
}

/**
 * Whether a bot is, at a moment between two others, right where a straight
 * line would put it. Then there is no need to draw it.
 */
export const isStraight = (
  from: Puppet,
  at: Puppet,
  to: Puppet,
  amount: number,
): boolean => {
  if (isBusy(from, to) || !isNear(from.lid, at.lid, to.lid, amount, LID)) {
    return false
  }

  for (const key in REACHES) {
    const channel = key as Channel
    const start = from.pose[channel]
    const end = to.pose[channel]

    if (!isNear(start, at.pose[channel], end, amount, REACHES[channel])) {
      return false
    }
  }

  return true
}
