import { clamp } from '../core/geometry.ts'
import { roomIn } from '../core/mold.ts'
import { RAYS } from '../core/sculpt.ts'
import type { Figure } from '../render/rig.ts'
import type { Spring } from './springs.ts'
import { pull, substeps } from './springs.ts'

/** A figure on its way to becoming another one. */
export interface Form {
  readonly values: number[]
  readonly speeds: number[]
  figure: Figure
}

const JELLY: Spring = [150, 10.5]
const SETTLED = 0.004

const flatten = (figure: Figure): number[] => {
  const { radii, size, shift, floor, face, room, gap } = figure

  return [...radii, size, ...shift, floor, ...face, room, gap]
}

const inflate = (values: readonly number[], sides: number): Figure => {
  const radii = values.slice(0, RAYS)
  const [size, shiftX, shiftY, floor, faceX, faceY, room, gap] =
    values.slice(RAYS)

  return {
    radii,
    size: size!,
    shift: [shiftX!, shiftY!],
    floor: floor!,
    face: [faceX!, faceY!],
    room: clamp(roomIn(radii)(faceX!, faceY!), 1, room!),
    gap: gap!,
    sides,
  }
}

export const formOf = (figure: Figure): Form => {
  const values = flatten(figure)

  return { values, speeds: values.map(() => 0), figure }
}

/** Moves a form towards a figure. Returns `false` once it has arrived. */
export const morph = (form: Form, goal: Figure, seconds: number): boolean => {
  if (form.figure === goal) return false

  const { values, speeds } = form
  const target = flatten(goal)
  const count = substeps(seconds)
  const slice = seconds / count
  let moving = false

  for (let index = 0; index < values.length; index++) {
    const end = target[index]!

    for (let step = 0; step < count; step++) {
      speeds[index] = pull(values[index]!, speeds[index]!, end, JELLY, slice)
      values[index]! += speeds[index]! * slice
    }

    moving ||=
      Math.abs(values[index]! - end) > SETTLED ||
      Math.abs(speeds[index]!) > SETTLED * 10
  }

  form.figure = moving ? inflate(values, goal.sides) : goal

  return moving
}
