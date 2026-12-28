import type { Gesture, GestureSpec } from './gestures.ts'
import { GESTURES } from './gestures.ts'
import type { State, StateSpec } from './states.ts'
import { STATES } from './states.ts'

export interface CustomState extends StateSpec {
  /** Built-in state to start from. Default: `'idle'`. */
  readonly from?: State
}

/**
 * Builds a state of your own on top of a built-in one. Whatever you leave
 * out comes from it. Define it once, outside of your components.
 *
 * @example
 * const focused = defineState({
 *   from: 'working',
 *   tint: ['#7c5cff', 0.4],
 *   pose: { open: 0.4, tilt: -4 },
 * })
 */
export const defineState = ({
  from = 'idle',
  pose,
  ...rest
}: CustomState): StateSpec => {
  const base = STATES[from]

  return { ...base, ...rest, pose: { ...base.pose, ...pose } }
}

export interface CustomGesture extends Partial<GestureSpec> {
  /** Built-in gesture to start from. Default: none, just the resting pose. */
  readonly from?: Gesture
  /** Seconds it takes. Default: `1`, or what `from` takes. */
  readonly seconds?: number
}

/**
 * Builds a gesture of your own, to `play` it or to give it to a state. List
 * the values each channel goes through: springs draw the curve between them.
 * Define it once, outside of your components.
 *
 * @example
 * const moonwalk = defineGesture({
 *   seconds: 1.2,
 *   track: { x: [0, -12, 12, 0], tilt: [0, 8, -8, 0] },
 * })
 *
 * bot.play(moonwalk)
 */
export const defineGesture = ({
  from,
  kick,
  track,
  ...rest
}: CustomGesture): GestureSpec => {
  const base = from && GESTURES[from]

  return {
    seconds: 1,
    ...base,
    ...rest,
    kick: { ...base?.kick, ...kick },
    track: { ...base?.track, ...track },
  }
}
