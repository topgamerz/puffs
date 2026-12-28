import { clamp } from './geometry.ts'
import type { Mold } from './mold.ts'
import { pour } from './mold.ts'
import type { Ball, Field, Part } from './sculpt.ts'
import { fieldOf, melt, nearest } from './sculpt.ts'
import type { Point } from './types.ts'

/** What a body of your own is made of. */
export interface CustomShape {
  /**
   * `[x, y, radius]` for a ball, or `[x, y, radius, x, y, radius]` for a neck
   * between two. Neither the place nor the scale matter: the result is always
   * fitted. A part that touches nothing stretches until it does.
   */
  readonly parts: readonly Part[]
  /** How much the parts melt together, from `1` to `12`. Default: `3`. */
  readonly softness?: number
}

const BALL: Part = [0, 0, 1]
const SPREAD = 52
const SOFTNESS = 3
const HARDEST = 0.5
const SOFTEST = 40
const NECK = 0.6
const THINNEST = 0.2

const ballsOf = (part: Part): readonly Ball[] => {
  if (part.length === 3) return [part]

  const [x, y, radius, ...end] = part

  return [[x, y, radius], end]
}

const isSolid = (part: Part): boolean => {
  return ballsOf(part).every(([x, y, radius]) => {
    return radius > 0 && Number.isFinite(x + y + radius)
  })
}

const heartOf = (balls: readonly Ball[]): Point => {
  let [x, y, total] = [0, 0, 0]

  for (const [ballX, ballY, radius] of balls) {
    const weight = radius ** 4

    x += ballX * weight
    y += ballY * weight
    total += weight
  }

  return [x / total, y / total]
}

/** Ties a part to the heart, so the body is always in one piece. */
const limbOf = (part: Part, [heartX, heartY]: Point, scale: number): Field => {
  const balls = ballsOf(part).map(([ballX, ballY, radius]): Ball => {
    const x = (ballX - heartX) * scale
    const y = (ballY - heartY) * scale

    return [x, y, Math.max(radius * scale, Math.hypot(x, y) * THINNEST)]
  })
  const [start, end] = balls
  const necks = balls.map(([x, y, radius]): Part => {
    return [0, 0, radius * NECK, x, y, radius]
  })
  const limb = end ? [...necks, [...start!, ...end] as const] : necks

  return nearest(limb.map(fieldOf))
}

/**
 * Builds a body of your own out of balls that melt into each other. Define it
 * once, outside of your components.
 *
 * @example
 * const mouse = defineShape({
 *   softness: 4,
 *   parts: [
 *     [0, 8, 28],
 *     [-26, -20, 17],
 *     [26, -20, 17],
 *   ],
 * })
 */
export const defineShape = ({
  parts,
  softness = SOFTNESS,
}: CustomShape): Mold => {
  const solid = parts.some(isSolid) ? parts.filter(isSolid) : [BALL]
  const balls = solid.flatMap(ballsOf)
  const heart = heartOf(balls)
  const reaches = balls.map(([x, y, radius]) => {
    return Math.hypot(x - heart[0], y - heart[1]) + radius
  })
  const scale = SPREAD / Math.max(...reaches)
  const limbs = solid.map((part) => limbOf(part, heart, scale))

  return pour(melt(limbs, clamp(softness || 0, HARDEST, SOFTEST)), 1)
}
