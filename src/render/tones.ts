import { mix, toHex, toOklch, turnBetween } from '../core/color.ts'
import { clamp } from '../core/geometry.ts'
import type { Oklch, Paint } from '../core/types.ts'
import type { Finish } from './finishes.ts'
import { FINISHES } from './finishes.ts'

/** The colours a paint turns into under the light. */
export interface Tones {
  readonly paint: Paint
  /** Where the light falls. */
  readonly lit: string
  /** Most of the surface. */
  readonly base: string
  /** Side that turns away from the light. */
  readonly deep: string
  /** Edge that faces the light. */
  readonly rim: string
  /** Darkest part of the shadow, and what falls on the floor. */
  readonly dark: string
  /** Light that comes back through the body on the shadow side. */
  readonly glow: string
  readonly ink: string
}

const SUN = 1.745
const NIGHT = 4.974
const DARK_BODY = 0.52
const PALE_INK = '#ffffff'
const FAR_APART = 0.12

const toward = (hue: number, goal: number, most: number): number => {
  return hue + clamp(turnBetween(hue, goal), -most, most)
}

const inkOn = (body: string): string => {
  const [lightness, , hue] = toOklch(body)

  return lightness < DARK_BODY
    ? PALE_INK
    : toHex([0.2, 0.045, toward(hue, NIGHT, 0.5)])
}

const distanceBetween = (from: Oklch, to: Oklch): number => {
  return Math.hypot(
    from[0] - to[0],
    from[1] * Math.cos(from[2]) - to[1] * Math.cos(to[2]),
    from[1] * Math.sin(from[2]) - to[1] * Math.sin(to[2]),
  )
}

const shaded = ([lightness, chroma, hue]: Oklch, amount: number): string => {
  return toHex([
    lightness - 0.11 * amount,
    chroma * (1 + 0.08 * amount),
    toward(hue, NIGHT, 0.2 * amount),
  ])
}

const vinyl = (paint: Paint): Tones => {
  const near = toOklch(paint[0])
  const far = toOklch(paint[1])
  const [lightness, chroma, hue] = near
  const headroom = 1.2 - lightness
  const spread = clamp(distanceBetween(near, far) / FAR_APART, 0, 1)
  const base = mix(...paint, 0.5)

  return {
    paint,
    base,
    lit: toHex([
      Math.min(0.985, lightness + headroom * 0.2),
      chroma * 0.9,
      toward(hue, SUN, 0.16),
    ]),
    rim: toHex([
      clamp(lightness + headroom * 0.38, 0.4, Math.max(lightness, 0.955)),
      chroma * 0.72,
      toward(hue, SUN, 0.2),
    ]),
    deep: shaded(far, 1 - spread),
    dark: shaded(far, 1.8 - spread),
    glow: toHex([far[0] + 0.085, far[1] * 1.2, toward(far[2], SUN, 0.2)]),
    ink: inkOn(base),
  }
}

const nacre = (paint: Paint): Tones => {
  const [, , near] = toOklch(paint[0])
  const [, , far] = toOklch(paint[1])
  const base = toHex([0.95, 0.036, near])

  return {
    paint,
    base,
    lit: toHex([0.97, 0.04, near - 0.9]),
    rim: toHex([0.83, 0.15, near - 1.6]),
    deep: toHex([0.82, 0.14, far + 1.2]),
    dark: toHex([0.69, 0.18, far + 0.25]),
    glow: toHex([0.91, 0.14, far - 2.2]),
    ink: inkOn(base),
  }
}

export const tonesOf = (paint: Paint, finish: Finish): Tones => {
  if (finish === 'pearl') return nacre(paint)

  const tones = vinyl(paint)
  const [lit, deep] = paint

  return FINISHES[finish].rim ? tones : { ...tones, lit, deep }
}

/** Colours somewhere between those of two bots. */
export const mixTones = (
  from: Tones,
  to: Tones,
  amount: number,
  finish: Finish,
): Tones => {
  const light = mix(from.paint[0], to.paint[0], amount)
  const shade = mix(from.paint[1], to.paint[1], amount)

  return {
    ...tonesOf([light, shade], finish),
    ink: mix(from.ink, to.ink, amount),
  }
}
