import { lerp } from './geometry.ts'
import { DIRECTIONS, RAYS } from './sculpt.ts'
import type { Point } from './types.ts'

/** Samples a full turn, interpolating across the join as well. */
export const resample = (radii: readonly number[]): number[] => {
  let longest = 0

  for (const radius of radii) {
    if (!Number.isFinite(radius) || radius <= 0) return []

    longest = Math.max(longest, radius)
  }

  if (!longest) return []

  return Array.from({ length: RAYS }, (_, ray) => {
    const at = (ray * radii.length) / RAYS
    const index = Math.floor(at)
    const next = (index + 1) % radii.length

    return lerp(radii[index]! / longest, radii[next]! / longest, at - index)
  })
}

/** The centre of area stays put when an edge is split into smaller ones. */
const centroid = (points: readonly Point[]): readonly [Point, number] => {
  let [x, y, area] = [0, 0, 0]
  let [a, b] = points.at(-1)!

  for (const [c, d] of points) {
    const cross = a * d - b * c

    x += (a + c) * cross
    y += (b + d) * cross
    area += cross
    a = c
    b = d
  }

  return [[x / (3 * area), y / (3 * area)], area]
}

type HalfPlane = (point: Point) => number

/** Clip a convex region to the inner side of an edge of the logo. */
const clip = (region: readonly Point[], side: HalfPlane): Point[] => {
  const inside: Point[] = []
  let last = region.at(-1)!
  let before = side(last)

  for (const point of region) {
    const after = side(point)

    if (before * after < 0) {
      const t = before / (before - after)

      inside.push([lerp(last[0], point[0], t), lerp(last[1], point[1], t)])
    }
    if (after >= 0) inside.push(point)
    last = point
    before = after
  }

  return inside
}

/**
 * From the kernel of a polygon every edge is visible. The centroid usually
 * works, but for a thin L it can even fall outside the logo. In that case
 * intersect the inner half-planes to find the elbow. Overhangs can leave
 * no such region, so keep the centroid for the outermost crossings.
 */
const originOf = (polygon: readonly Point[]): Point | undefined => {
  const [middle, area] = centroid(polygon)
  if (!area) return undefined

  const winding = Math.sign(area)
  let sides = polygon.map(([x, y], i): HalfPlane => {
    const [a, b] = polygon[(i + 1) % polygon.length]!

    return ([u, v]) => winding * ((a - x) * (v - y) - (b - y) * (u - x))
  })

  let origin = middle
  let region: Point[] = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]

  // Only cut along edges we cannot see yet. This avoids clipping against
  // thousands of tiny segments when a logo has just one notch.
  while (sides.length) {
    const visible: HalfPlane[] = []

    for (const side of sides) {
      if (side(origin) >= 0) visible.push(side)
      else {
        region = clip(region, side)
        if (region.length < 3) return middle
      }
    }
    if (visible.length === sides.length) break

    const [inside, size] = centroid(region)

    if (size <= Number.EPSILON) return middle
    origin = inside
    sides = visible
  }

  return origin
}

/**
 * Cross the ray with each edge. Count a vertex on only one side of the
 * line, so a ray through a corner works in either winding order. A body
 * has just one radius per direction, so keep the outermost crossing.
 */
const reach = (edge: readonly Point[], [cos, sin]: Point): number => {
  let [a, b] = edge.at(-1)!
  let before = cos * b - sin * a
  let far = 0

  for (const [x, y] of edge) {
    const after = cos * y - sin * x

    if (before > 0 !== after > 0) {
      far = Math.max(far, (a * y - b * x) / (after - before))
    }

    a = x
    b = y
    before = after
  }

  return far
}

/** Close the polygon and measure it in the same directions as a sculpted body. */
export const traceContour = (
  points: readonly Point[],
  center?: Point,
): number[] => {
  if (points.length < 3) return []

  // Work near zero, at unit scale, before multiplying coordinates.
  let [left, top] = points[0]!
  let [right, bottom] = points[0]!

  for (const [x, y] of points) {
    left = Math.min(left, x)
    top = Math.min(top, y)
    right = Math.max(right, x)
    bottom = Math.max(bottom, y)
  }

  const scale = Math.max(right - left, bottom - top)

  if (!scale || !Number.isFinite(scale)) return []

  const local = ([x, y]: Point): Point => [
    (x - left) / scale,
    (y - top) / scale,
  ]
  const polygon = points.map(local)
  const origin = center ? local(center) : originOf(polygon)

  if (!origin) return []

  const [cx, cy] = origin
  const edge = polygon.map(([x, y]): Point => [x - cx, y - cy])

  return DIRECTIONS.map((direction) => reach(edge, direction))
}
