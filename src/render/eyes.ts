import { TAU, clamp, lerp, round } from '../core/geometry.ts'
import type { Eyes } from '../core/traits.ts'
import type { Point } from '../core/types.ts'
import type { Pose } from '../motion/pose.ts'
import type { Body } from './body.ts'
import type { Glyph, Side } from './glyphs.ts'
import { EYE_POINTS, glyphOutline } from './glyphs.ts'
import type { Frame } from './nodes.ts'
import type { Rig } from './rig.ts'

export type Outline = readonly Point[]

/** Draws an outline, as text or as anything else, and how to close it. */
export type Pen<Ink> = (outline: Outline, close?: string) => Ink

export type Gaze = readonly [left: Outline, right: Outline]

/** Centre and horizontal and vertical radii on the drawing. */
export interface Ellipse {
  readonly cx: number
  readonly cy: number
  readonly rx: number
  readonly ry: number
}

interface Face {
  readonly eyes: Gaze
  readonly ink: string
  readonly glints: readonly Ellipse[]
}

type Lens = readonly [width: number, height: number, corner: number]

const LENSES: Readonly<Record<Eyes, Lens>> = {
  pill: [7.4, 13.2, 9],
  oval: [9.8, 13.4, 9],
  dot: [8, 8, 9],
  tall: [5.4, 16, 9],
  block: [8.6, 10.8, 2.6],
  big: [13.4, 16.4, 9],
}

const GAP = 9.9
const LIFT = 2.6
const ROOMY = 38
const GLYPH_SIZE = 6.6
const LINE = 3.7
const BOW = 11.6
const RISE = 4.8
const LID = 0.62
const APART = 1.4
const BEHIND = 0.06
const SLIT = 0.17
const SMALL_BOOST = 1.2
const WHIRL = TAU / 1.6
const FAINT = 0.15
const TALL = 6.6
const THINNEST = 0.1

const boxed = (
  angle: number,
  halfWidth: number,
  halfHeight: number,
  corner: number,
): Point => {
  const bend = Math.min(corner, halfWidth, halfHeight)
  const across = Math.cos(angle)
  const down = Math.sin(angle)

  return [
    Math.sign(across) * (halfWidth - bend) + across * bend,
    Math.sign(down) * (halfHeight - bend) + down * bend,
  ]
}

const bowed = (angle: number, halfWidth: number, rise: number): Point => {
  const thick = LINE / 2
  const straight = halfWidth - thick
  const x = Math.cos(angle) * halfWidth
  const base = clamp(x, -straight, straight)
  const past = x - base
  const y = Math.sign(Math.sin(angle)) * Math.sqrt(thick ** 2 - past ** 2)
  const turn = Math.atan((2 * rise * base) / halfWidth ** 2)

  return [
    base + past * Math.cos(turn) - y * Math.sin(turn),
    rise * ((base / halfWidth) ** 2 - 0.4) +
      past * Math.sin(turn) +
      y * Math.cos(turn),
  ]
}

const eyeOutline = (eyes: Eyes, pose: Pose, side: Side): Outline => {
  const [width, height, corner] = LENSES[eyes]
  const winking = clamp(side * pose.wink, 0, 1)
  const open = clamp(pose.open * (1 - winking), SLIT, 1.3)
  const bend = clamp(Math.abs(pose.arc), 0, 1)
  const halfWidth = Math.max(THINNEST, width * pose.wide) / 2
  const halfHeight = (height * open) / 2
  const bowWidth = Math.max(width * 1.24, BOW) / 2
  const lid = LID * Math.abs(pose.slant) - 1

  return Array.from({ length: EYE_POINTS }, (_, index): Point => {
    const angle = ((index + 0.5) / EYE_POINTS) * TAU
    const [x, y] = boxed(angle, halfWidth, halfHeight, corner)
    const brow = lid - (pose.slant * side * x * LID) / halfWidth
    const shut = Math.max(y, brow * halfHeight)

    if (!bend) return [x, shut]

    const [bowX, bowY] = bowed(angle, bowWidth, Math.sign(pose.arc) * RISE)

    return [lerp(x, bowX, bend), lerp(shut, bowY, bend)]
  })
}

const spun = (outline: Outline, angle: number): Outline => {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)

  return outline.map(([x, y]) => [x * cos - y * sin, x * sin + y * cos])
}

const glyphEye = (glyph: Glyph, time: number, side: Side): Outline => {
  const outline = glyphOutline(glyph, GLYPH_SIZE, side)

  return glyph === 'swirl' ? spun(outline, time * -WHIRL) : outline
}

export const gazeOf = (
  eyes: Eyes,
  pose: Pose,
  time: number,
  glyph?: Glyph,
): Gaze => {
  if (glyph) return [glyphEye(glyph, time, -1), glyphEye(glyph, time, 1)]

  return [eyeOutline(eyes, pose, -1), eyeOutline(eyes, pose, 1)]
}

type Extent = readonly [halfWidth: number, halfHeight: number]

const extentOf = (outline: Outline): Extent => {
  let width = 0
  let height = 0

  for (const [x, y] of outline) {
    width = Math.max(width, Math.abs(x))
    height = Math.max(height, Math.abs(y))
  }

  return [width, height]
}

const dot = ({ cx: x, cy: y, rx: width, ry: height }: Ellipse): string => {
  const rx = round(width)
  const ry = round(height)

  return `M${round(x - rx)} ${round(y)}a${rx} ${ry} 0 1 0 ${round(rx * 2)} 0a${rx} ${ry} 0 1 0 ${round(rx * -2)} 0`
}

type Spark = readonly [x: number, y: number, radius: number]

const sparkOf = (
  [width, height]: Extent,
  { arc, glint }: Pose,
  glyph?: Glyph,
): Spark => {
  if (glyph) return [-0.46, -0.42, glyph === 'heart' ? 1.45 : 0]

  const awake = clamp((height / width) * 2 - 1, 0, 1)
  const straight = clamp(1 - Math.abs(arc) * 2, 0, 1)

  return [
    -0.26,
    -0.47,
    Math.min(width, height) * 0.4 * awake * straight * glint,
  ]
}

/**
 * How far the eyes can go to either side from where they look. The edge counts
 * less the farther up or down it is, and `blur` rounds its corners off, so the
 * eyes never slide in jerks.
 */
const reachFrom = (
  edge: readonly Point[],
  [x, y]: Point,
  height: number,
  blur: number,
): number => {
  const sum = edge.reduce((total, [edgeX, edgeY]) => {
    const away = Math.abs(edgeY - y)
    const cost = Math.abs(edgeX - x) + (away ** 3 * 0.4) / height ** 2

    return total + Math.exp(-cost / blur)
  }, 0)

  // A very thin logo can make every weight round to zero. In that case
  // let the measured room set the spacing, as it does for a closed gap.
  return sum ? -Math.log(sum) * blur : 0
}

type Fit = readonly [reach: number, grow: number]

/** How far the eyes go and how much they grow, so that both of them fit. */
const fitOf = (
  edge: readonly Point[],
  [x, y]: Point,
  room: number,
  [width, height]: Extent,
  { pitch, grow }: Pose,
): Fit => {
  const line: Point = [x, y - Math.sin(pitch) * room]
  const free = reachFrom(edge, line, Math.max(1, height * grow), room * 0.08)
  const reach = Math.max(free, room * 0.4)

  return [reach, Math.min(grow, (reach * 0.5) / width)]
}

const inkFor = ({ finish, tones }: Rig): string => {
  if (finish === 'line') return tones.base
  if (finish === 'glass') return 'currentColor'

  return tones.ink
}

/** Project both eyes onto the moving body before choosing how to draw them. */
export const faceOf = (
  rig: Rig,
  body: Body,
  pose: Pose,
  [left, right]: Gaze,
  glyph: Glyph | undefined,
): Face => {
  const { figure, small } = rig
  const { face, room, sides, gap } = figure
  const scale = ((room + ROOMY) / (ROOMY * 2)) * (small ? SMALL_BOOST : 1)
  const faceX = face[0]
  const faceY = face[1] * Math.cos(sides * pose.roll) - LIFT * scale
  const extents = [extentOf(left), extentOf(right)] as const
  const width = Math.max(extents[0][0], extents[1][0])
  const height = Math.max(extents[0][1], extents[1][1], TALL)
  const largest: Extent = [width * scale, height * scale]
  const [reach, grow] = fitOf(body.edge, [faceX, faceY], room, largest, pose)
  const apart = Math.max(GAP * gap, width * grow + APART) * scale
  const size = scale * grow
  const glints: Ellipse[] = []

  const place = (x: number, y: number): Point => {
    return body.carry(
      faceX + Math.sin(x / reach + pose.yaw) * reach,
      faceY + Math.sin(y / room - pose.pitch) * room,
    )
  }

  const eyeOf = (outline: Outline, extent: Extent, side: Side): Outline => {
    const middle = side * Math.min(apart, reach)
    const facing = Math.cos(middle / reach + pose.yaw)

    if (facing < BEHIND) return []

    const [sparkX, sparkY, spark] = sparkOf(extent, pose, glyph)
    const radius = spark * size * pose.puff
    if (radius >= FAINT) {
      const [cx, cy] = place(
        middle + extent[0] * sparkX * size,
        extent[1] * sparkY * size,
      )

      glints.push({ cx, cy, rx: radius * facing, ry: radius })
    }

    return outline.map(([x, y]) => place(middle + x * size, y * size))
  }

  return {
    eyes: [eyeOf(left, extents[0], -1), eyeOf(right, extents[1], 1)],
    ink: inkFor(rig),
    glints,
  }
}

export const eyesFrame = <Ink>(
  { eyes: [left, right], ink: fill, glints }: Face,
  pen: Pen<Ink>,
): Frame<Ink> => {
  return {
    eyeL: { d: left.length ? pen(left) : '', fill },
    eyeR: { d: right.length ? pen(right) : '', fill },
    sparks: { d: glints.map(dot).join('') },
  }
}
