import { TAU, lerp } from '../core/geometry.ts'
import type { Mold } from '../core/mold.ts'
import { RAYS } from '../core/sculpt.ts'
import type { Point } from '../core/types.ts'
import type { Pose } from '../motion/pose.ts'

/** A finger pressed into the edge of the body. */
export interface Dent {
  readonly angle: number
  readonly depth: number
}

export interface Body {
  /** Edge of the body, one point per ray, on the 100 × 100 canvas. */
  readonly outline: readonly Point[]
  /** The same edge before `carry`, which is where the face lives. */
  readonly edge: readonly Point[]
  /** Angle of the first ray. */
  readonly turn: number
  /** Horizontal and vertical stretch of the material. */
  readonly stretch: Point
  /** Middle of the body once everything has moved it. */
  readonly middle: Point
  /** Carries a point of the resting body along with it. */
  readonly carry: (x: number, y: number) => Point
}

const CENTER = 50
const DEGREE = TAU / 360
const THINNEST = 0.16
const DENT_WIDTH = 0.62
const HALF_HEIGHT = 40
const NEAREST = 1

const rippleAt = (angle: number, time: number, height: number): number => {
  if (!height) return 0

  return (
    height *
    (Math.sin(angle * 3 + time * 2.3) * 0.034 +
      Math.sin(angle * 5 - time * 3.7) * 0.016 +
      Math.sin(angle * 2 - time * 1.4) * 0.022)
  )
}

const dentAt = (angle: number, { angle: center, depth }: Dent): number => {
  if (!depth) return 0

  const away = Math.cos(angle - center)
  const near = Math.exp((away - 1) / DENT_WIDTH ** 2)

  return depth * (near - 0.18)
}

/** How much wider a body gets at each height as it slumps. */
export const sagAt = (sag: number, y: number): number => {
  const low = (y + HALF_HEIGHT) / (HALF_HEIGHT * 2)

  return 1 + sag * (low - 0.42) * 0.42
}

export const bodyOf = (
  mold: Mold,
  pose: Pose,
  time: number,
  dent: Dent,
): Body => {
  const { radii, size, shift, floor, sides } = mold
  const { squash, puff, sag, melt, ripple, sway } = pose
  const flip = Math.cos(sides * pose.roll)
  const lean = pose.tilt * DEGREE
  const cos = Math.cos(lean)
  const sin = Math.sin(lean)
  const width =
    puff * (1 + squash * 0.7) * (1 - THINNEST * Math.sin(pose.yaw) ** 2)
  const height = puff * (1 - squash) * (1 - sag * 0.07)

  const settle = (x: number, y: number): Point => {
    const above = floor - y

    return [
      CENTER +
        shift[0] +
        x * width * sagAt(sag, y) +
        (sway * above) / HALF_HEIGHT,
      CENTER + shift[1] * flip + floor - above * height,
    ]
  }

  const carry = (x: number, y: number): Point => {
    return settle(x * cos - y * sin, x * sin + y * cos)
  }

  const edge = radii.map((radius, ray): Point => {
    const angle = (ray / RAYS) * TAU + pose.roll
    const wave =
      1 + rippleAt(angle + lean, time, ripple) - dentAt(angle + lean, dent)
    const reach = Math.max(NEAREST, lerp(radius, size, melt) * wave)

    return [Math.cos(angle) * reach, Math.sin(angle) * reach]
  })

  return {
    outline: edge.map(([x, y]) => carry(x, y)),
    edge,
    turn: pose.roll + lean,
    stretch: [width, height],
    middle: settle(0, 0),
    carry,
  }
}
