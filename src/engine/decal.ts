import { blob, clamp } from '../core/geometry.ts'
import type { Matrix } from '../core/matrix.ts'
import {
  ORIGIN,
  SAME,
  carry,
  fitOf,
  middleOf,
  spreadOf,
} from '../core/matrix.ts'
import type { Point } from '../core/types.ts'
import { ALONG } from '../render/defs.ts'

/** The lights of a body, as they were when they were last drawn. */
export interface Decal {
  readonly path: string
  readonly middle: Point
  /** The edge they were drawn along, around its middle. */
  readonly shape: readonly Point[]
  readonly spread: Matrix
}

/** How far lights can be from the edge. They are too soft to tell. */
const LOOSE = 0.4
/** How much they can stretch before they look thinner on one side. */
const BEND = 0.12
/** How far they can go up or down the way the light falls. */
const SHIFT = 2
const FALL = Math.atan2(ALONG.y2 - ALONG.y1, ALONG.x2 - ALONG.x1)

/** A blur looks the same drawn this wide, in pixels, and then enlarged. */
const WIDE = 90
/** A bot can shrink after it is drawn, so it always has some to spare. */
const FINEST = 0.125

/** How small to draw what is blurred. A blur takes as long as it is large. */
export const grainOf = (svg: Element): number => {
  const { width } = svg.getBoundingClientRect()

  return clamp(WIDE / (width * devicePixelRatio), FINEST, 1)
}

export const decalOf = (outline: readonly Point[]): Decal => {
  const middle = middleOf(outline)
  const spread = spreadOf(outline, middle)

  return {
    path: blob(outline),
    middle,
    shape: carry(SAME, outline, middle),
    spread,
  }
}

/** What takes a decal to a body, unless the body has moved too much for it. */
export const placeOf = (
  { middle, shape, spread }: Decal,
  outline: readonly Point[],
): string | undefined => {
  const goal = middleOf(outline)
  const fit = fitOf(shape, spread, outline, goal)
  const isLike = fit.every((value, index) => {
    return Math.abs(value - SAME[index]!) < BEND
  })
  const isNear = carry(fit, shape, ORIGIN).every(([x, y], index) => {
    const [edgeX, edgeY] = outline[index]!
    const [fromX, fromY] = shape[index]!
    const right = x + goal[0] - fromX - middle[0]
    const down = y + goal[1] - fromY - middle[1]
    const shift = right * Math.cos(FALL) + down * Math.sin(FALL)

    return (
      Math.abs(shift) < SHIFT &&
      Math.hypot(x + goal[0] - edgeX, y + goal[1] - edgeY) < LOOSE
    )
  })

  if (!isLike || !isNear) return undefined

  const [[x, y]] = carry(fit, [middle], ORIGIN) as [Point]

  const place = [...fit, goal[0] - x, goal[1] - y]

  return `matrix(${place.map((value) => +value.toFixed(4)).join(' ')})`
}
