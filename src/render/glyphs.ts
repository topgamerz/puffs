import { TAU } from '../core/geometry.ts'
import type { Point } from '../core/types.ts'

/** Shapes the eyes can turn into. */
export type Glyph = 'heart' | 'star' | 'cross' | 'swirl' | 'chevron'

export type Side = -1 | 1

export const EYE_POINTS = 32

const heart = (step: number): Point => {
  const turn = step * TAU + Math.PI / 2
  const y =
    13 * Math.cos(turn) -
    5 * Math.cos(2 * turn) -
    2 * Math.cos(3 * turn) -
    Math.cos(4 * turn)

  return [1.12 * Math.sin(turn) ** 3, 0.04 - y / 15]
}

const star = (step: number): Point => {
  const turn = step * TAU
  const radius = 0.82 + 0.34 * Math.cos(5 * (turn + Math.PI / 2))

  return [Math.cos(turn) * radius, Math.sin(turn) * radius]
}

const cross = (step: number): Point => {
  const turn = step * TAU
  const spoke = Math.abs(Math.cos(2 * (turn - TAU / 8)))
  const radius = 0.34 + 0.86 * spoke ** 5

  return [Math.cos(turn) * radius, Math.sin(turn) * radius]
}

const swirl = (step: number): Point => {
  const outwards = step < 0.5
  const along = outwards ? step * 2 : 2 - step * 2
  const turn = along * Math.PI * 3.1
  const radius = 0.16 + along * 0.92 + (outwards ? 0 : 0.24)

  return [Math.cos(turn) * radius, Math.sin(turn) * radius]
}

const chevron = (step: number, side: Side): Point => {
  const turn = step * TAU
  const y = Math.sin(turn)

  return [
    side * (Math.abs(y) - 0.5) * 1.15 + Math.sign(Math.cos(turn)) * 0.36,
    y * 0.95,
  ]
}

type Draw = (step: number, side: Side) => Point

export const GLYPHS: Readonly<Record<Glyph, Draw>> = {
  heart,
  star,
  cross,
  swirl,
  chevron,
}

export const glyphOutline = (
  glyph: Glyph,
  size: number,
  side: Side,
): Point[] => {
  return Array.from({ length: EYE_POINTS }, (_, index) => {
    const [x, y] = GLYPHS[glyph](index / EYE_POINTS, side)

    return [x * size, y * size]
  })
}
