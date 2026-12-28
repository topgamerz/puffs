import { TAU } from './geometry.ts'
import type { Mold } from './mold.ts'
import { pour } from './mold.ts'
import type { Field, Part } from './sculpt.ts'
import { blend, facets } from './sculpt.ts'

export type Shape =
  | 'circle'
  | 'squircle'
  | 'pebble'
  | 'pill'
  | 'egg'
  | 'drop'
  | 'triangle'
  | 'diamond'
  | 'hexagon'
  | 'star'
  | 'flower'
  | 'clover'
  | 'heart'
  | 'cloud'
  | 'ghost'
  | 'cat'
  | 'bear'
  | 'bunny'

const ring = (count: number, distance: number, radius: number): Part[] => {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * TAU

    return [Math.sin(angle) * distance, -Math.cos(angle) * distance, radius]
  })
}

const arms = (
  count: number,
  length: number,
  from: number,
  to: number,
): Part[] => {
  return ring(count, length, to).map(([x, y, radius]) => {
    return [0, 0, from, x, y, radius]
  })
}

const SHAPES: Readonly<Record<Shape, readonly [field: Field, sides: number]>> =
  {
    circle: [blend([[0, 0, 40]], 1), 1],
    squircle: [facets(4, 36, 7), 4],
    pebble: [
      blend(
        [
          [-14, 8, 30],
          [12, 6, 33],
          [6, -10, 27],
        ],
        9,
      ),
      1,
    ],
    pill: [blend([[-17, 0, 30, 17, 0, 30]], 1), 2],
    egg: [blend([[0, 6, 36, 0, -15, 27]], 1), 1],
    drop: [
      blend(
        [
          [0, 12, 32],
          [0, 4, 24, 0, -36, 4],
        ],
        7,
      ),
      1,
    ],
    triangle: [facets(3, 23, 6.5, 0.5), 3],
    diamond: [facets(4, 34, 5, 0.5), 4],
    hexagon: [facets(6, 37, 3.6, 0.5), 6],
    star: [blend(arms(5, 39, 20, 8.5), 5), 5],
    flower: [blend([[0, 0, 28], ...ring(8, 30, 11)], 3), 8],
    clover: [
      blend(
        [
          [-17.7, -17.7, 20],
          [17.7, -17.7, 20],
          [-17.7, 17.7, 20],
          [17.7, 17.7, 20],
        ],
        3.4,
      ),
      4,
    ],
    heart: [
      blend(
        [
          [-17, -12, 23, -1, 27, 7],
          [17, -12, 23, 1, 27, 7],
        ],
        3,
      ),
      1,
    ],
    cloud: [
      blend(
        [
          [-28, 12, 16],
          [29, 13, 15],
          [-11, -10, 23],
          [17, -3, 19],
          [-18, 14, 14, 18, 14, 14],
        ],
        2.2,
      ),
      1,
    ],
    ghost: [
      blend(
        [
          [0, -8, 32, 0, 8, 32],
          [-21, 30, 11],
          [0, 31, 11],
          [21, 30, 11],
        ],
        2,
      ),
      1,
    ],
    cat: [
      blend(
        [
          [0, 5, 35],
          [-20, -10, 16, -27, -34, 3.6],
          [20, -10, 16, 27, -34, 3.6],
        ],
        4,
      ),
      1,
    ],
    bear: [
      blend(
        [
          [0, 5, 35],
          [-25, -24, 12.5],
          [25, -24, 12.5],
        ],
        3,
      ),
      1,
    ],
    bunny: [
      blend(
        [
          [0, 12, 31],
          [-13, -12, 10, -16, -34, 9],
          [13, -12, 10, 16, -34, 9],
        ],
        3.4,
      ),
      1,
    ],
  }

const molds = new Map<Shape, Mold>()

/** Casting a shape takes a moment, so it is done once. */
export const moldOf = (shape: Shape): Mold => {
  const mold = molds.get(shape) ?? pour(...SHAPES[shape])

  molds.set(shape, mold)

  return mold
}
