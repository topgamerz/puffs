import { TAU } from './geometry.ts'
import type { Field } from './sculpt.ts'
import { DIRECTIONS, RAYS, cast, fieldOf, nearest } from './sculpt.ts'
import type { Point } from './types.ts'

/**
 * A body, measured and ready to use. `defineShape` makes one. What is inside
 * may change in any version.
 */
export interface Mold {
  /** Distance from the middle to the edge, every five degrees. */
  readonly radii: readonly number[]
  /** Radius of the circle that covers the same area. */
  readonly size: number
  /** From the middle of the canvas to the middle of the body. */
  readonly shift: Point
  /** Lowest point of the body. */
  readonly floor: number
  /** Middle of the roomiest spot in the body: that is where the face goes. */
  readonly face: Point
  /** Radius of that spot. */
  readonly room: number
  /** How many times it looks the same in one full roll. */
  readonly sides: number
}

const SIZE = 40
const LIMIT = 46
const ASIDE_COST = 0.3

const COMPASS: readonly Point[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]

/** Points of the edge of a body, one per ray. */
const edgeOf = (radii: readonly number[]): Point[] => {
  return radii.map((radius, ray) => {
    const [cos, sin] = DIRECTIONS[ray]!

    return [cos * radius, sin * radius]
  })
}

const middleOf = (values: readonly number[]): readonly [number, number] => {
  const low = Math.min(...values)
  const high = Math.max(...values)

  return [(low + high) / 2, (high - low) / 2]
}

/** How much room there is around a point, up to the edge of the body. */
export const roomIn = (radii: readonly number[]): Field => {
  const edge = edgeOf(radii)
  const sides = edge.map(([fromX, fromY], ray) => {
    const [toX, toY] = edge[(ray + 1) % RAYS]!

    return fieldOf([fromX, fromY, 0, toX, toY, 0])
  })

  return nearest(sides)
}

const holds = (radii: readonly number[], [x, y]: Point): boolean => {
  const ray = Math.round((Math.atan2(y, x) / TAU) * RAYS + RAYS) % RAYS

  return Math.hypot(x, y) < radii[ray]!
}

const roomiest = (radii: readonly number[], roomAt: Field): Point => {
  const worthOf = ([x, y]: Point): number => {
    return roomAt(x, y) - Math.abs(x) * ASIDE_COST
  }
  let spot: Point = [0, 0]
  let step = 8

  while (step > 0.2) {
    const [x, y] = spot
    const enough = worthOf(spot) + 0.05
    const better = COMPASS.map(([aside, down]): Point => {
      return [x + aside * step, y + down * step]
    }).find((point) => holds(radii, point) && worthOf(point) > enough)

    if (better) spot = better
    else step /= 2
  }

  return spot
}

/** Fits one distance per ray to the canvas and finds room for the face. */
export const fitRadii = (rough: readonly number[], sides = 1): Mold => {
  const outline = edgeOf(rough)
  const [x, halfWidth] = middleOf(outline.map((point) => point[0]))
  const [y, halfHeight] = middleOf(outline.map((point) => point[1]))
  const area = Math.hypot(...rough) / Math.sqrt(RAYS)
  const scale = Math.min(SIZE / area, LIMIT / Math.max(halfWidth, halfHeight))
  const radii = rough.map((radius) => radius * scale)
  const roomAt = roomIn(radii)
  const face = roomiest(radii, roomAt)

  return {
    radii,
    size: area * scale,
    shift: [-x * scale, -y * scale],
    floor: (y + halfHeight) * scale,
    face,
    room: roomAt(...face),
    sides,
  }
}

/** Measures a body and fits it to the canvas. */
export const pour = (field: Field, sides: number): Mold => {
  return fitRadii(cast(field), sides)
}
