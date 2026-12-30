import { coated } from '../core/color.ts'
import { TAU, round } from '../core/geometry.ts'
import { middleOf } from '../core/matrix.ts'
import type { Point } from '../core/types.ts'
import type { Pose } from '../motion/pose.ts'
import type { Body } from './body.ts'
import type { Pen } from './eyes.ts'
import { COAT, GRIP, evenly, fabricOf, slideOf } from './fur.ts'
import type { Frame } from './nodes.ts'
import { translate } from './nodes.ts'
import type { Rig } from './rig.ts'

/** How much darker the skin is than the hair that grows on it. */
const SHADE = 0.25
/** The surface moves farther than the edge, but less than the eyes. */
const SLIDE = 0.65

/** The fabric turns and stretches with its body, and slides with the face. */
export const fabricFrame = <Ink>(
  { figure, tones, finish }: Rig,
  body: Body,
  pose: Pose,
  lag: Point,
  pen: Pen<Ink>,
): Frame<Ink> => {
  const { face, room, radii } = figure
  const { lit, base, deep, dark } = tones
  const cos = Math.cos(pose.roll)
  const sin = Math.sin(pose.roll)
  const [right, down] = slideOf(pose, room)

  /** The face stays upright, however much the body rolls under it. */
  const upright = (x: number, y: number): Point => {
    return [x * cos + y * sin, y * cos - x * sin]
  }

  const tufts = evenly(body.outline, radii, upright(right * GRIP, down * GRIP))
  // A pattern must cover both ends of a lopsided shape, as it does in a film.
  const middle = finish === 'plush' ? body.middle : middleOf(tufts)
  const frame: Frame<Ink> = {
    // Some browsers draw a stray marker where a closed path ends.
    skin: { d: pen(tufts, '') },
    fabric: fabricOf(body.outline),
    hide: {},
    pelt: {
      transform: [
        translate(...middle),
        `scale(${body.stretch.map(round).join(' ')})`,
        `rotate(${round((body.turn * 360) / TAU)})`,
      ].join(' '),
    },
    shade: { fill: dark, stroke: dark },
  }

  if (finish !== 'plush') {
    const at = upright(right * SLIDE, down * SLIDE)

    frame.texture = { transform: translate(...at) }

    return frame
  }

  const shaded = (tone: string): Frame[string] => {
    return { 'stop-color': coated(tone, dark, SHADE) }
  }

  for (const [index, { grip }] of COAT.entries()) {
    const at = upright((face[0] + right) * grip, (face[1] + down) * grip)

    frame[`coat${index}`] = { transform: translate(...at) }
  }

  return {
    ...frame,
    lit: shaded(lit),
    base: shaded(base),
    deep: shaded(deep),
    wisps: { transform: translate(...lag) },
    shine: { stroke: lit },
  }
}
