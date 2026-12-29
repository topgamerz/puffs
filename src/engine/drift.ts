import type { Channel, Pose } from '../motion/pose.ts'
import type { Moment } from '../render/frame.ts'
import type { Rig } from '../render/rig.ts'

/** All that a frame is drawn from. */
export interface Shot {
  readonly rig: Rig
  readonly pose: Pose
  readonly moment: Moment
}

/**
 * How far each channel takes the point of a bot that it moves the most, in
 * units of its canvas. The channels of the eyes are not here: their outlines
 * tell.
 */
const REACH = /* @__PURE__ */ Object.entries({
  x: 1,
  y: 1,
  float: 1,
  tilt: 1,
  roll: 56,
  squash: 93,
  puff: 94,
  sag: 8,
  melt: 16,
  ripple: 3.2,
  sway: 2.3,
  yaw: 40,
  pitch: 40,
  grow: 13,
  glint: 3,
  glow: 10,
} satisfies Partial<Pose>) as readonly (readonly [Channel, number])[]

const DENT = 50
/** How fast waves run along the edge, in units per second. */
const WAVES = 8

/** What a bot does not do little by little. */
const isCut = (before: Shot, after: Shot): boolean => {
  const [old, now] = [before.moment, after.moment]

  return (
    before.rig.figure !== after.rig.figure ||
    before.rig.tones !== after.rig.tones ||
    old.glyph !== now.glyph ||
    old.gleam !== now.gleam ||
    old.dent.angle !== now.dent.angle
  )
}

/** At most how far any point of a bot goes from one drawing to another. */
export const driftOf = (before: Shot, after: Shot): number => {
  if (isCut(before, after)) return Infinity

  const [old, now] = [before.moment, after.moment]
  let eyes = 0
  let drift =
    Math.abs(now.dent.depth - old.dent.depth) * DENT +
    Math.abs(now.lag[0] - old.lag[0]) +
    Math.abs(now.lag[1] - old.lag[1]) +
    Math.abs(after.pose.ripple * (now.time - old.time)) * WAVES

  for (const [channel, reach] of REACH) {
    drift += Math.abs(after.pose[channel] - before.pose[channel]) * reach
  }

  now.gaze.forEach((outline, side) => {
    if (outline === old.gaze[side]) return

    outline.forEach(([x, y], index) => {
      const [oldX, oldY] = old.gaze[side]![index]!

      eyes = Math.max(eyes, Math.abs(x - oldX) + Math.abs(y - oldY))
    })
  })

  return drift + eyes
}
