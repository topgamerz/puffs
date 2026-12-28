import { TAU, lerp } from '../core/geometry.ts'
import { RAYS } from '../core/sculpt.ts'
import type { Point } from '../core/types.ts'
import type { Body } from './body.ts'

const STEPS = 9
const FROM = -2.74
const TO = -1.74
const OUTER = 0.86
const INNER = 0.69
const SPOT_ANGLE = -2.96
const SPOT_REACH = 0.79
const SLOPE = Math.exp((TAU / RAYS) * 0.7)

const KERNEL = [-6, -3, 0, 3, 6].map((offset) => {
  return [offset, Math.exp(-((offset / 4.4) ** 2))] as const
})
const WEIGHT = KERNEL.reduce((sum, [, weight]) => sum + weight, 0)

const edgeAt = ({ outline, turn }: Body, angle: number): Point => {
  const ray = ((angle - turn) / TAU) * RAYS
  const first = Math.floor(ray)
  const rest = ray - first
  let x = 0
  let y = 0

  for (const [offset, weight] of KERNEL) {
    const index = (((first + offset) % RAYS) + RAYS) % RAYS
    const [fromX, fromY] = outline[index]!
    const [toX, toY] = outline[(index + 1) % RAYS]!

    x += lerp(fromX, toX, rest) * weight
    y += lerp(fromY, toY, rest) * weight
  }

  return [x / WEIGHT, y / WEIGHT]
}

const between = ([x, y]: Point, [toX, toY]: Point, amount: number): Point => {
  return [lerp(x, toX, amount), lerp(y, toY, amount)]
}

/**
 * The same body without its bumps: the edge only moves away from the middle
 * little by little. Reflections follow this one, because on the real one they
 * would bend around every ear.
 */
export const soften = (body: Body): Body => {
  const { outline, middle } = body
  const reaches = outline.map(([x, y]) => {
    return Math.hypot(x - middle[0], y - middle[1])
  })
  const calm = [...reaches]

  for (const turn of [1, RAYS - 1]) {
    for (let step = 0; step < RAYS * 2; step++) {
      const ray = (step * turn) % RAYS
      const next = (ray + turn) % RAYS

      calm[next] = Math.min(calm[next]!, calm[ray]! * SLOPE)
    }
  }

  return {
    ...body,
    outline: outline.map((point, ray) => {
      return between(middle, point, calm[ray]! / reaches[ray]! || 0)
    }),
  }
}

/** Reflection that follows the edge of the body from the inside. */
export const streakOf = (body: Body): Point[] => {
  const middle = (OUTER + INNER) / 2
  const half = (OUTER - INNER) / 2
  const far: Point[] = []
  const near: Point[] = []

  for (let step = 0; step <= STEPS; step++) {
    const edge = edgeAt(body, lerp(FROM, TO, step / STEPS))
    const bulge = Math.sin((Math.PI * (step + 0.35)) / (STEPS + 0.7))
    const fat = half * Math.sqrt(bulge)

    far.push(between(body.middle, edge, middle + fat))
    near.push(between(body.middle, edge, middle - fat))
  }

  return [...far, ...near.reverse()]
}

/** Small reflection right below the streak. */
export const spotOf = (body: Body): Point => {
  return between(body.middle, edgeAt(body, SPOT_ANGLE), SPOT_REACH)
}
