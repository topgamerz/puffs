import { lerp } from '../core/geometry.ts'
import type { Point } from '../core/types.ts'
import type { Outline } from '../render/eyes.ts'
import { short } from './short.ts'

export const middleOf = (outline: Outline): Point => {
  let x = 0
  let y = 0

  for (const point of outline) {
    x += point[0]
    y += point[1]
  }

  return [x / outline.length, y / outline.length]
}

export const mixOutlines = (
  from: Outline,
  to: Outline,
  amount: number,
): Outline => {
  return from.map(([x, y], index): Point => {
    const [toX, toY] = to[index]!

    return [lerp(x, toX, amount), lerp(y, toY, amount)]
  })
}

/** The same outline, starting from another of its points. */
export const readFrom = (outline: Outline, start: number): Outline => {
  return [...outline.slice(start), ...outline.slice(0, start)]
}

const CENT = 100

const stepTo = (from: Point, [x, y]: Point): Point => {
  return [Math.round(x * CENT) - from[0], Math.round(y * CENT) - from[1]]
}

const pair = ([x, y]: Point): string => {
  return `${short(x / CENT)} ${short(y / CENT)}`
}

/**
 * Writes the same curve as `blob`, but as steps from one point to the next,
 * which takes a third less.
 */
export const pathOf = (outline: Outline): string => {
  const stops = outline.map((point, index) => {
    return middleOf([point, outline[(index + 1) % outline.length]!])
  })
  let at = stepTo([0, 0], stops.at(-1)!)
  let path = `M${pair(at)}q${pair(stepTo(at, outline[0]!))}`

  for (const [index, stop] of stops.entries()) {
    const step = stepTo(at, stop)

    path += `${index === 1 ? 't' : ' '}${pair(step)}`
    at = [at[0] + step[0], at[1] + step[1]]
  }

  return `${path.replaceAll(' -', '-')}z`
}
