import { coated } from '../core/color.ts'
import { TAU, round } from '../core/geometry.ts'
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

/** The hair turns and stretches with the body, and goes along with the face. */
export const furFrame = <Ink>(
  { figure, tones }: Rig,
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

  const shaded = (tone: string): Frame[string] => {
    return { 'stop-color': coated(tone, dark, SHADE) }
  }

  /** The face stays upright, however much the body rolls under it. */
  const upright = (x: number, y: number): Point => {
    return [x * cos + y * sin, y * cos - x * sin]
  }

  const tufts = evenly(body.outline, radii, upright(right * GRIP, down * GRIP))
  const patches = COAT.map(({ grip }, index) => {
    const at = upright((face[0] + right) * grip, (face[1] + down) * grip)

    return [`coat${index}`, { transform: translate(...at) }]
  })

  return {
    ...(Object.fromEntries(patches) as Frame),
    lit: shaded(lit),
    base: shaded(base),
    deep: shaded(deep),
    // Some browsers grow a stray tuft where a closed path ends.
    skin: { d: pen(tufts, '') },
    wisps: { transform: translate(...lag) },
    fabric: fabricOf(body.outline),
    hide: {},
    pelt: {
      transform: [
        translate(...body.middle),
        `scale(${body.stretch.map(round).join(' ')})`,
        `rotate(${round((body.turn * 360) / TAU)})`,
      ].join(' '),
    },
    shine: { stroke: lit },
    shade: { fill: dark, stroke: dark },
  }
}
