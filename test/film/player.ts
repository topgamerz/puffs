import { lerp } from '../../src/core/geometry.ts'
import type { Spot } from '../helpers.ts'

const NUMBER = /-?\d*\.?\d+/g

const numbersIn = (text: string): number[] => {
  return (text.match(NUMBER) ?? []).map(Number)
}

/** Where the curves of a path end. Only knows how films write theirs. */
export const spotsIn = (path: string): Spot[] => {
  const [startX, startY, , , ...steps] = numbersIn(path)
  let at: Spot = [startX!, startY!]
  const spots = [at]

  for (let index = 0; index < steps.length; index += 2) {
    at = [at[0] + steps[index]!, at[1] + steps[index + 1]!]
    spots.push(at)
  }

  return spots
}

/** What an animation is worth at some second, as a browser would tell it. */
const valueAt = (animation: Element, seconds: number): number[] => {
  const read = (name: string) => animation.getAttribute(name)!
  const times = read('keyTimes').split(';').map(Number)
  const values = read('values').split(';').map(numbersIn)
  const progress = (seconds / Number.parseFloat(read('dur'))) % 1
  const next = Math.max(
    1,
    times.findIndex((time) => time >= progress),
  )
  const [from, to] = [times[next - 1]!, times[next]!]
  const amount = (progress - from) / (to - from)

  return values[next]!.map((value, index) => {
    return lerp(values[next - 1]![index]!, value, amount)
  })
}

type Move = (spot: Spot, numbers: readonly number[]) => Spot

const RADIAN = Math.PI / 180

const MOVES: Readonly<Record<string, Move>> = {
  translate: ([x, y], [across, down]) => [x + across!, y + down!],
  rotate: ([x, y], [angle]) => {
    const [cos, sin] = [Math.cos(angle! * RADIAN), Math.sin(angle! * RADIAN)]

    return [x * cos - y * sin, x * sin + y * cos]
  },
  skewX: ([x, y], [angle]) => [x + y * Math.tan(angle! * RADIAN), y],
  scale: ([x, y], [across, down]) => [x * across!, y * down!],
}

type Step = readonly [type: string, numbers: readonly number[]]

const stepsAt = (
  part: Element,
  seconds: number,
  attribute = 'transform',
): Step[] => {
  const moves = [...part.children].filter((child) => {
    return child.localName === 'animateTransform'
  })
  const written = part.getAttribute(attribute)!.matchAll(/(\w+)\(([^)]*)\)/g)

  if (!moves.length) {
    return [...written].map(([, type, text]) => [type!, numbersIn(text!)])
  }

  return moves.map((move) => {
    return [move.getAttribute('type')!, valueAt(move, seconds)]
  })
}

const follow = (steps: readonly Step[], spot: Spot): Spot => {
  return steps.reduceRight(
    (at, [type, numbers]) => MOVES[type]!(at, numbers),
    spot,
  )
}

/** Where something shows once itself and the body it is on have moved. */
export const lightAt = (
  light: Element,
  body: Element,
  spot: Spot,
  seconds: number,
  attribute = 'gradientTransform',
): Spot => {
  const back = stepsAt(light, seconds, attribute)

  return follow(stepsAt(body, seconds), follow(back, spot))
}

/** Where an outline is at some second, by itself or in the group it is in. */
export const playAt = (
  part: Element,
  seconds: number,
  place = part,
): Spot[] => {
  const bend = part.querySelector('animate[attributeName=d]')
  const path = bend
    ? `M${valueAt(bend, seconds).join(' ')}`
    : part.getAttribute('d')!
  const steps = stepsAt(place, seconds)

  return spotsIn(path).map((spot) => follow(steps, spot))
}

/** What an attribute of a part is worth at some second. */
export const readAt = (
  part: Element,
  attribute: string,
  seconds: number,
): number[] => {
  const change = [...part.children].find((child) => {
    return child.getAttribute('attributeName') === attribute
  })

  return change
    ? valueAt(change, seconds)
    : numbersIn(part.getAttribute(attribute)!)
}
