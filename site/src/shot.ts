import type { Point, State } from 'botijo'
import { poseOf } from 'botijo'
import type { CSSProperties } from 'react'

const CANVAS = 100
/** Height of a frame for each unit of its width, as in `states.css`. */
const RATIO = 0.8
const CLOSEST = 1.6
const MARGIN = 6

const rangeOf = (values: readonly number[]) => {
  const start = Math.min(...values)
  const end = Math.max(...values)

  return { middle: (start + end) / 2, length: end - start + 2 * MARGIN }
}

/**
 * Goes up close to the eyes of a bot in each state. The frame has room for
 * where they are at rest too, so you can tell when they look away.
 */
export const closeUps = (
  name: string,
  states: readonly State[],
): readonly CSSProperties[] => {
  const rest = poseOf({ name }).eyes.flat()

  return states.map((state) => {
    const { eyes, badge } = poseOf({ name, state })
    const points: Point[] = [...rest, ...eyes.flat()]

    if (badge) {
      const { center, radius } = badge
      const [x, y] = center

      points.push([x - radius, y - radius], [x + radius, y + radius])
    }

    const across = rangeOf(points.map(([x]) => x))
    const down = rangeOf(points.map(([, y]) => y))
    const zoom = Math.min(
      CLOSEST,
      CANVAS / across.length,
      (CANVAS * RATIO) / down.length,
    )

    return {
      '--x': across.middle.toFixed(1),
      '--y': down.middle.toFixed(1),
      '--zoom': zoom.toFixed(2),
    } as CSSProperties
  })
}
