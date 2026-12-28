import type { Spring } from '../motion/springs.ts'
import { pull } from '../motion/springs.ts'
import type { Dent } from '../render/body.ts'
import { INTACT } from '../still.ts'

/** How the edge of the body gives way to a finger. */
export interface Skin {
  readonly dent: Dent
  readonly speed: number
}

const PRESS = 0.24
const JELLY: Spring = [300, 10]

export const SMOOTH: Skin = { dent: INTACT, speed: 0 }

/** `pressed` is the direction of the finger, if there is one. */
export const giveWay = (
  { dent, speed }: Skin,
  pressed: number | undefined,
  seconds: number,
): Skin => {
  const goal = pressed === undefined ? 0 : PRESS
  const angle = pressed ?? dent.angle
  const next = pull(dent.depth, speed, goal, JELLY, seconds)
  const depth = dent.depth + next * seconds
  const settled = Math.abs(depth - goal) < 0.001 && Math.abs(next) < 0.01

  return settled
    ? { dent: { angle, depth: goal }, speed: 0 }
    : { dent: { angle, depth }, speed: next }
}
