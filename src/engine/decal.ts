import { blob, clamp } from '../core/geometry.ts'
import type { Cast } from '../core/matrix.ts'
import { SAME, castOf, gapOf, moveOf } from '../core/matrix.ts'
import type { Point } from '../core/types.ts'
import { ALONG } from '../render/defs.ts'
import { shifted } from '../render/fur.ts'

/** The lights of a body, and the edge they were drawn along. */
export interface Decal extends Cast {
  readonly path: string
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

/** Lights that go along an outline, or a bit inside of it. */
export const decalOf = (outline: readonly Point[], inset = 0): Decal => {
  const edge = inset ? shifted(outline, () => -inset) : outline

  return { path: blob(edge), ...castOf(outline) }
}

/** What takes a decal to a body, unless the body has moved too much for it. */
export const placeOf = (
  decal: Decal,
  outline: readonly Point[],
): string | undefined => {
  const { fit, transform, spots } = moveOf(decal, outline)
  const [middleX, middleY] = decal.middle
  const isLike = fit.every((value, index) => {
    return Math.abs(value - SAME[index]!) < BEND
  })
  const isNear = spots.every((spot, index) => {
    const [fromX, fromY] = decal.shape[index]!
    const right = spot[0] - fromX - middleX
    const down = spot[1] - fromY - middleY
    const shift = right * Math.cos(FALL) + down * Math.sin(FALL)

    return Math.abs(shift) < SHIFT && gapOf(spot, outline[index]!) < LOOSE
  })

  return isLike && isNear ? transform : undefined
}
