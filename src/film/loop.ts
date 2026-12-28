import { ease } from '../motion/life.ts'

type Mix<T> = (from: T, to: T, amount: number) => T

/**
 * Makes a film end where it begins: its first frames come little by little
 * from the ones that would follow the last one.
 */
export const closeLoop = <T>(
  frames: readonly T[],
  tail: readonly T[],
  mix: Mix<T>,
): T[] => {
  const seam = tail.length - 1

  return frames.map((frame, index) => {
    return index < seam ? mix(tail[index]!, frame, ease(index / seam)) : frame
  })
}
