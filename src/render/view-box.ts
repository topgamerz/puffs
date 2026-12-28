import { round } from '../core/geometry.ts'

const BOX = 100

/**
 * The smallest square with the usual box in it where everything fits. A bot
 * can leave its box on a page, but an image is cut there. Takes the
 * coordinates one after another, as a path does.
 */
export const viewBoxFor = (
  coordinates: readonly number[],
  margin = 0,
): string => {
  const low = [0, 0]
  const high = [BOX, BOX]

  coordinates.forEach((at, index) => {
    low[index % 2] = Math.min(low[index % 2]!, at - margin)
    high[index % 2] = Math.max(high[index % 2]!, at + margin)
  })

  const side = Math.ceil(Math.max(...high.map((at, axis) => at - low[axis]!)))
  const start = low.map((at, axis) => round((at + high[axis]! - side) / 2))

  return [...start, side, side].join(' ')
}
