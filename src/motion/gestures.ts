import type { Channel, Pose } from './pose.ts'

export type Gesture =
  | 'hop'
  | 'nod'
  | 'shake'
  | 'wink'
  | 'spin'
  | 'flip'
  | 'pop'
  | 'gasp'
  | 'sigh'

/**
 * Values that channels go through. `y` is not here: a jump is a `kick`, and
 * gravity does the rest. Neither is `sway`, which follows movement by itself.
 */
export type Track = {
  readonly [Key in Exclude<Channel, 'y' | 'sway'>]?: readonly number[]
}

export interface GestureSpec {
  /** Seconds it takes. */
  readonly seconds: number
  /**
   * Values each channel goes through, evenly spread along the gesture, as if
   * the bot were at rest. They add up with whatever it is doing. Repeat one to
   * hold it.
   */
  readonly track?: Track
  /** Speed given to some channels at the start. `{ y: -112 }` is a hop. */
  readonly kick?: Partial<Pose>
  /** Whole turns around itself, like a top. */
  readonly spins?: number
  /** Whole somersaults. */
  readonly flips?: number
  /** Whether a sweep of light crosses the body. */
  readonly gleams?: boolean
  /** Changes the pose in place, for whatever a `track` cannot say. */
  readonly motion?: (pose: Pose, elapsed: number) => void
}

/** What each gesture does. Every `track` ends at rest, so nothing is left. */
export const GESTURES: Readonly<Record<Gesture, GestureSpec>> = {
  hop: {
    seconds: 0.5,
    kick: { y: -112, squash: -2.6 },
  },
  nod: {
    seconds: 0.84,
    track: {
      pitch: [0, -0.48, 0, 0.34, 0, -0.17, 0, 0, 0],
      squash: [0, 0.06, 0, -0.04, 0, 0.02, 0, 0, 0],
    },
  },
  shake: {
    seconds: 0.78,
    track: {
      yaw: [0, 1.1, 0, -1, 0, 0.7, 0, -0.4, 0, 0.2, 0, 0, 0],
      x: [0, 6, 0, -5, 0, 4, 0, -2, 0, 1, 0, 0, 0],
    },
  },
  wink: {
    seconds: 0.6,
    track: { wink: [1, 1, 1, 1, 0, 0], tilt: [6, 6, 6, 6, 0, 0] },
  },
  spin: {
    seconds: 0.9,
    spins: 1,
    track: { squash: [0, -0.04, -0.05, -0.04, 0] },
  },
  flip: {
    seconds: 0.62,
    kick: { y: -168, squash: -3.2 },
    flips: 1,
  },
  pop: {
    seconds: 0.8,
    kick: { puff: -16 },
    track: { puff: [0, 0, 1, 1, 1], squash: [0, 0, -0.15, 0.1, 0] },
  },
  gasp: {
    seconds: 0.9,
    track: {
      squash: [0, -0.25, -0.2, -0.15, 0, 0],
      grow: [1, 1.5, 1.5, 1.4, 1, 1],
    },
  },
  sigh: {
    seconds: 1.4,
    track: {
      puff: [1, 1.1, 1.1, 0.95, 0.95, 1, 1],
      squash: [0, -0.1, -0.1, 0.1, 0.1, 0.1, 0],
      sag: [0, -0.3, -0.3, 1.2, 1.2, 1, 0],
      pitch: [0, 0.2, 0.2, -0.2, -0.2, -0.1, 0],
      open: [1, 1, 0, 0, 0, 0.5, 1],
    },
  },
}

/**
 * Parts of some states. On their own nobody would know what they mean, so they
 * cannot be played by name.
 */
export const CHEER: GestureSpec = {
  seconds: 1.1,
  kick: { y: -134, squash: -3 },
  spins: 1,
  gleams: true,
  track: { arc: [1, 0] },
}

export const SHINE: GestureSpec = {
  seconds: 1,
  gleams: true,
}

export const POKE: GestureSpec = {
  seconds: 0.7,
  kick: { squash: 3.6, ripple: 6 },
  track: { open: [0, 0, 0, 1, 1, 1, 1] },
}

export const kicksOf = (
  spec: GestureSpec,
): readonly (readonly [Channel, number])[] => {
  return Object.entries(spec.kick ?? {}) as [Channel, number][]
}
