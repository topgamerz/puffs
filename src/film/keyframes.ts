import { lerp } from '../core/geometry.ts'

type Numbers = readonly number[]

const strayOf = (
  from: Numbers,
  to: Numbers,
  amount: number,
  numbers: Numbers,
): number => {
  const isAlike = [from, to].every(({ length }) => length === numbers.length)

  if (!isAlike) return Number.POSITIVE_INFINITY

  let stray = 0

  for (let index = 0; index < to.length; index++) {
    const straight = lerp(from[index]!, to[index]!, amount)

    stray = Math.max(stray, Math.abs(numbers[index]! - straight))
  }

  return stray
}

const split = (
  track: readonly Numbers[],
  times: Numbers,
  tolerance: number,
  from: number,
  to: number,
): number[] => {
  const span = times[to]! - times[from]!
  let worst = tolerance
  let turn = 0

  for (let at = from + 1; at < to; at++) {
    const amount = (times[at]! - times[from]!) / span
    const stray = strayOf(track[from]!, track[to]!, amount, track[at]!)

    if (stray > worst) {
      worst = stray
      turn = at
    }
  }

  if (!turn) return [from]

  return [
    ...split(track, times, tolerance, from, turn),
    ...split(track, times, tolerance, turn, to),
  ]
}

/**
 * Frames that are enough to tell the whole movement: the ones in between are
 * where a straight line would put them, give or take the tolerance.
 */
export const keyframesOf = (
  track: readonly Numbers[],
  times: Numbers,
  tolerance: number,
): number[] => {
  const last = track.length - 1

  return [...split(track, times, tolerance, 0, last), last]
}
