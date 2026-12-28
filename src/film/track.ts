import { tag } from '../render/nodes.ts'
import { keyframesOf } from './keyframes.ts'
import { short } from './short.ts'

/** When each frame of a loop is shown, from 0 to 1, and how long it lasts. */
export interface Loop {
  readonly seconds: number
  readonly times: readonly number[]
}

/** Numbers that change along a loop, and how to write any of its frames. */
export interface Track {
  readonly attribute: string
  /** Which transform it is, for an attribute that is made of them. */
  readonly type?: string
  readonly numbers: readonly (readonly number[])[]
  /** How far from its place something can be without anybody noticing. */
  readonly tolerance: number
  readonly write: (frame: number) => string
}

/** Whether a track goes anywhere at all. */
export const isMoving = ({ numbers, tolerance }: Track): boolean => {
  const [first] = numbers

  return numbers.some((frame) => {
    return (
      frame.length !== first!.length ||
      frame.some((number, index) => {
        return Math.abs(number - first![index]!) > tolerance
      })
    )
  })
}

/**
 * Writes a track as an animation that never ends. It replaces what the still
 * drawing says, or goes on top of the ones before it.
 */
export const animationOf = (
  { attribute, type, numbers, tolerance, write }: Track,
  { seconds, times }: Loop,
  isExtra = false,
): string => {
  const keys = keyframesOf(numbers, times, tolerance)

  return tag(type ? 'animateTransform' : 'animate', {
    attributeName: attribute,
    type,
    additive: isExtra ? 'sum' : undefined,
    dur: `${short(seconds, 3)}s`,
    repeatCount: 'indefinite',
    keyTimes: keys.map((key) => short(times[key]!, 3)).join(';'),
    values: keys.map(write).join(';'),
  })
}
