import { clamp, round } from '../core/geometry.ts'
import type { Point } from '../core/types.ts'
import type { Pose } from '../motion/pose.ts'
import type { Body, Dent } from './body.ts'
import { bodyOf } from './body.ts'
import type { Gaze, Pen } from './eyes.ts'
import { eyesFrame } from './eyes.ts'
import { fabricFrame } from './fabric-frame.ts'
import { FINISHES } from './finishes.ts'
import type { Glyph } from './glyphs.ts'
import type { Frame } from './nodes.ts'
import { translate } from './nodes.ts'
import type { Rig } from './rig.ts'
import { soften, spotOf, streakOf } from './shine.ts'
import type { Tones } from './tones.ts'

/** What a frame needs to know besides the pose. */
export interface Moment {
  readonly gaze: Gaze
  readonly glyph: Glyph | undefined
  /** Seconds the bot has been alive. */
  readonly time: number
  readonly dent: Dent
  /** How far a sweep of light has crossed the body, from 0 to 1. */
  readonly gleam: number
  /** How far loose hair trails behind the body. */
  readonly lag: Point
}

const SHADOW_GAP = 7
const SPOT = 2
const CROWDED = 12
const SWEEP = 184

const tonesFrame = (tones: Tones): Frame => {
  return {
    lit: { 'stop-color': tones.lit },
    base: { 'stop-color': tones.base },
    deep: { 'stop-color': tones.deep },
    rim: { 'stop-color': tones.rim },
    dark: { 'stop-color': tones.dark },
    glow: { 'stop-color': tones.glow },
  }
}

const shadowFrame = ({ figure }: Rig, pose: Pose): Frame => {
  const near = clamp(1 + (pose.y + pose.float) / 60, 0.3, 1.1)

  return {
    shadow: {
      cx: round(50 + figure.shift[0] + pose.x),
      cy: round(50 + figure.shift[1] + figure.floor + SHADOW_GAP),
      rx: round(figure.size * 0.7 * near * pose.puff * (1 + pose.squash * 0.5)),
      'fill-opacity': round(near * 0.55),
    },
  }
}

const polishFrame = <Ink>(
  body: Body,
  room: number,
  gleam: number,
  pen: Pen<Ink>,
): Frame<Ink> => {
  const soft = soften(body)
  const [spotX, spotY] = spotOf(soft)

  return {
    streak: { d: pen(streakOf(soft)) },
    spot: {
      cx: round(spotX),
      cy: round(spotY),
      r: round(clamp((room - CROWDED) / 5, 0, SPOT)),
    },
    gleam: {
      transform: `translate(${round(gleam * SWEEP)} 0)`,
      'fill-opacity': gleam > 0 && gleam < 1 ? 0.55 : 0,
    },
  }
}

export const bodyFor = (rig: Rig, pose: Pose, moment: Moment): Body => {
  return bodyOf(rig.figure, pose, moment.time, moment.dent)
}

/** Works out every attribute that changes while a bot moves. */
export const paintFrame = <Ink>(
  rig: Rig,
  pose: Pose,
  moment: Moment,
  pen: Pen<Ink>,
  body: Body = bodyFor(rig, pose, moment),
): Frame<Ink> => {
  const { rim, polish, fabric } = FINISHES[rig.finish]
  const frame: Frame<Ink> = {
    ...tonesFrame(rig.tones),
    ...(fabric
      ? fabricFrame(rig, body, pose, moment.lag, pen)
      : { skin: { d: pen(body.outline) } }),
    bot: {
      transform: translate(pose.x, pose.y + pose.float),
    },
    ...eyesFrame(rig, body, pose, moment.gaze, moment.glyph, pen),
  }

  if (rig.shadow) Object.assign(frame, shadowFrame(rig, pose))
  if (rim) frame.light = { 'fill-opacity': round(clamp(pose.glow, 0, 1)) }
  if (polish) {
    const room = rig.figure.room * pose.puff

    Object.assign(frame, polishFrame(body, room, moment.gleam, pen))
  }

  return frame
}
