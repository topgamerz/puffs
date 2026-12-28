import type { Color } from './colors.ts'
import { lerp } from './geometry.ts'
import { pick, unit } from './hash.ts'
import type { Shape } from './shapes.ts'

export type Eyes = 'pill' | 'oval' | 'dot' | 'tall' | 'block' | 'big'

/** What a name turns into. */
export interface Traits {
  readonly shape: Shape
  readonly color: Color
  readonly eyes: Eyes
  /** Gap between the eyes. `1` is the average bot. */
  readonly gap: number
  /** Side it likes to look at, from `-1` to `1`. */
  readonly side: number
  /** From `0` to `1`. Keeps bots from moving in unison. */
  readonly phase: number
}

interface Weights {
  readonly shape: Readonly<Record<Shape, number>>
  readonly color: Readonly<Record<Color, number>>
  readonly eyes: Readonly<Record<Eyes, number>>
}

/**
 * How often each value comes out of a name. A new value starts at `0`: it can
 * be asked for, but nobody's bot changes until the next major version.
 */
export const WEIGHTS: Weights = {
  shape: {
    circle: 3,
    squircle: 3,
    pebble: 3,
    pill: 2,
    egg: 2,
    drop: 2,
    triangle: 2,
    diamond: 2,
    hexagon: 2,
    star: 2,
    flower: 2,
    clover: 2,
    heart: 1,
    cloud: 2,
    ghost: 2,
    cat: 1.5,
    bear: 1.5,
    bunny: 1.5,
  },
  color: {
    tangerine: 3,
    honey: 3,
    lime: 2,
    leaf: 2,
    mint: 3,
    teal: 2,
    sky: 3,
    cobalt: 3,
    grape: 3,
    lilac: 3,
    bubblegum: 3,
    rose: 2,
    cherry: 2,
    peach: 3,
    milk: 1,
    ink: 1,
  },
  eyes: {
    pill: 5,
    oval: 3,
    dot: 2,
    tall: 2,
    block: 2,
    big: 1.5,
  },
}

/**
 * The look a name gives. Same name, same bot, on every machine and in every
 * version of the same major.
 */
export const traitsOf = (name: string): Traits => {
  const seed = name.normalize('NFC')

  return {
    shape: pick(seed, 'shape', WEIGHTS.shape),
    color: pick(seed, 'color', WEIGHTS.color),
    eyes: pick(seed, 'eyes', WEIGHTS.eyes),
    gap: lerp(0.88, 1.16, unit(seed, 'gap')),
    side: lerp(-1, 1, unit(seed, 'side')),
    phase: unit(seed, 'phase'),
  }
}
