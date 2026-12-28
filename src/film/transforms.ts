import { TAU } from '../core/geometry.ts'
import type { Placement } from './movement.ts'
import type { Part } from './part.ts'
import { short } from './short.ts'
import type { Loop, Track } from './track.ts'
import { animationOf, isMoving } from './track.ts'

type Numbers = readonly number[]

/** One of the steps of a placement, and how to write it. */
type Transform = readonly [
  type: string,
  numbersOf: (placement: Placement) => Numbers,
  write: (numbers: Numbers) => string,
]

const degrees = ([angle]: Numbers): string => short((angle! * 360) / TAU)

const pair = ([x, y]: Numbers): string => `${short(x!)} ${short(y!)}`

const ratio = ([x, y]: Numbers): string => `${short(x!, 3)} ${short(y!, 3)}`

/** Takes a shape to its place. */
export const THERE: readonly Transform[] = [
  ['translate', ({ move }) => move, pair],
  ['rotate', ({ turn }) => [turn], degrees],
  ['skewX', ({ skew }) => [Math.atan(skew)], degrees],
  ['scale', ({ stretch }) => stretch, ratio],
]

/** Undoes it, from the last step to the first. */
export const BACK: readonly Transform[] = [
  ['scale', ({ stretch: [x, y] }) => [1 / (x || 1), 1 / (y || 1)], ratio],
  ['skewX', ({ skew }) => [-Math.atan(skew)], degrees],
  ['rotate', ({ turn }) => [-turn], degrees],
  ['translate', ({ move: [x, y] }) => [-x, -y], pair],
]

interface Trip {
  readonly attribute: string
  readonly steps: readonly Transform[]
  readonly placements: readonly Placement[]
  /** How far from its place each point can be, and how far they are. */
  readonly slip: number
  readonly reach: number
}

/** Puts something where its placements say, without the steps it can skip. */
export const transformPart = (
  { attribute, steps, placements, slip, reach }: Trip,
  loop: Loop,
): Part => {
  const tracks = steps
    .map(([type, numbersOf, write]): Track => {
      const numbers = placements.map(numbersOf)

      return {
        attribute,
        type,
        numbers,
        tolerance: type === 'translate' ? slip : slip / reach,
        write: (frame) => write(numbers[frame]!),
      }
    })
    .filter((track) => track.type === 'translate' || isMoving(track))
  const animations = tracks.map((track, index) => {
    return animationOf(track, loop, index > 0)
  })

  return {
    attrs: {
      [attribute]: tracks
        .map(({ type, write }) => `${type}(${write(0)})`)
        .join(''),
    },
    animations: tracks.some(isMoving) ? animations.join('') : '',
  }
}
