import { TAU, clamp, lerp } from './geometry.ts'
import type { Point } from './types.ts'

export type Ball = readonly [x: number, y: number, radius: number]

/**
 * A ball, or a neck between two balls when it has six numbers. The body is
 * around 100 units wide and `0, 0` is its centre.
 */
export type Part =
  | Ball
  | readonly [
      x: number,
      y: number,
      radius: number,
      endX: number,
      endY: number,
      endRadius: number,
    ]

export type Field = (x: number, y: number) => number

export const RAYS = 72

/** Clockwise from the right, one unit vector per point of the outline. */
export const DIRECTIONS: readonly Point[] = /* @__PURE__ */ Array.from(
  { length: RAYS },
  (_, ray): Point => {
    const angle = (ray / RAYS) * TAU

    return [Math.cos(angle), Math.sin(angle)]
  },
)

const REACH = 200
const STRIDES = 60
const CLOSE = 0.004

/** How far a point is from the edge of a part, below zero inside of it. */
export const fieldOf = (part: Part): Field => {
  const [fromX, fromY, from, toX = fromX, toY = fromY, to = from] = part
  const length = Math.hypot(toX - fromX, toY - fromY)

  if (length <= Math.abs(from - to)) {
    const [centerX, centerY] = from > to ? [fromX, fromY] : [toX, toY]
    const radius = Math.max(from, to)

    return (x, y) => Math.hypot(x - centerX, y - centerY) - radius
  }

  const axisX = (toX - fromX) / length
  const axisY = (toY - fromY) / length
  const taper = (to - from) / length
  const slant = taper / Math.sqrt(1 - taper * taper)

  return (x, y) => {
    const along = (x - fromX) * axisX + (y - fromY) * axisY
    const across = Math.abs((x - fromX) * axisY - (y - fromY) * axisX)
    const step = clamp((along + across * slant) / length, 0, 1)

    return Math.hypot(along - step * length, across) - lerp(from, to, step)
  }
}

export const nearest = (fields: readonly Field[]): Field => {
  return (x, y) => {
    return fields.reduce((least, field) => {
      return Math.min(least, field(x, y))
    }, Infinity)
  }
}

/** The nearest field, or the farthest one when the softness is negative. */
export const melt = (fields: readonly Field[], softness: number): Field => {
  return (x, y) => {
    const sum = fields.reduce((total, field) => {
      return total + Math.exp(-field(x, y) / softness)
    }, 0)

    return -softness * Math.log(sum)
  }
}

export const blend = (parts: readonly Part[], softness: number): Field => {
  return melt(parts.map(fieldOf), softness)
}

export const facets = (
  sides: number,
  size: number,
  softness: number,
  turn = 0,
): Field => {
  const planes = Array.from({ length: sides }, (_, side): Field => {
    const angle = ((side + turn) / sides) * TAU
    const normalX = Math.sin(angle)
    const normalY = -Math.cos(angle)

    return (x, y) => x * normalX + y * normalY - size
  })

  return melt(planes, -softness)
}

/**
 * Measures a body from its middle, every five degrees. Each ray walks in from
 * afar, as long a stride as the field allows, up to the first edge it meets.
 */
export const cast = (field: Field): number[] => {
  return DIRECTIONS.map(([cos, sin]) => {
    let reach = REACH

    for (let stride = 0; stride < STRIDES; stride++) {
      const gap = field(cos * reach, sin * reach)

      if (gap < CLOSE) break

      reach -= gap
    }

    return reach
  })
}
