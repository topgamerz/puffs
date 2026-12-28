import { clamp } from '../core/geometry.ts'
import type { GestureSpec } from '../motion/gestures.ts'
import { ease, trace } from '../motion/life.ts'
import type { Channel, Pose } from '../motion/pose.ts'
import { REST } from '../motion/pose.ts'

/** A gesture that is being performed. */
export interface Act {
  readonly spec: GestureSpec
  /** Second of the life of the bot when it began. */
  readonly start: number
}

type Acts = readonly Act[]

export const ongoing = (acts: Acts, time: number): Acts => {
  return acts.filter(({ spec, start }) => time - start < spec.seconds)
}

export const perform = (acts: Acts, time: number, pose: Pose): void => {
  for (const { spec, start } of acts) {
    const { seconds, track, motion } = spec
    const elapsed = time - start

    for (const [key, values] of Object.entries(track ?? {})) {
      const channel = key as Channel

      pose[channel] += trace(values ?? [], elapsed / seconds) - REST[channel]
    }

    motion?.(pose, elapsed)
  }
}

export const turnsOf = (
  acts: Acts,
  time: number,
  kind: 'spins' | 'flips',
): number => {
  return acts.reduce((turns, { spec, start }) => {
    const whole = (spec[kind] ?? 0) | 0

    return turns + whole * ease((time - start) / spec.seconds)
  }, 0)
}

export const gleamOf = (acts: Acts, time: number): number => {
  const act = acts.find(({ spec }) => spec.gleams)

  return act ? clamp((time - act.start) / act.spec.seconds, 0, 1) : 0
}
