import type { Channel, Pose } from './pose.ts'

export type Gesture =
  | 'hop'
  | 'nod'
  | 'shake'
  | 'wink'
  | 'wiggle'
  | 'spin'
  | 'flip'
  | 'poke'
  | 'shine'
  | 'cheer'
  | 'pop'
  | 'bow'
  | 'shrug'
  | 'gasp'
  | 'doubletake'
  | 'sigh'
  | 'stretch'
  | 'sneeze'
  | 'roll'
  | 'melt'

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
  wiggle: {
    seconds: 1.19,
    kick: { ripple: 9 },
    track: { tilt: [0, 15, 0, -14, 0, 11, 0, -8, 0, 5, 0, -2, 0, 0, 0] },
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
  poke: {
    seconds: 0.7,
    kick: { squash: 3.6, ripple: 6 },
    track: { open: [0, 0, 0, 1, 1, 1, 1] },
  },
  shine: {
    seconds: 1,
    gleams: true,
  },
  cheer: {
    seconds: 1.1,
    kick: { y: -134, squash: -3 },
    spins: 1,
    gleams: true,
    track: { arc: [1, 0] },
  },
  pop: {
    seconds: 0.8,
    kick: { puff: -16 },
    track: { puff: [0, 0, 1, 1, 1], squash: [0, 0, -0.15, 0.1, 0] },
  },
  bow: {
    seconds: 1.3,
    track: {
      pitch: [0, 0.2, -0.7, -0.7, -0.7, 0.1, 0],
      squash: [0, -0.1, 0.1, 0.1, 0.1, -0.1, 0],
      open: [1, 1, 0, 0, 0, 1, 1],
    },
  },
  shrug: {
    seconds: 1.1,
    track: {
      sag: [0, 0.5, -1, -1, 0.5, 0],
      squash: [0, 0.1, -0.1, -0.1, 0.1, 0],
      tilt: [0, 0, 9, 9, 0, 0],
      yaw: [0, 0, -0.4, -0.4, 0, 0],
      open: [1, 1, 0.5, 0.5, 1, 1],
    },
  },
  gasp: {
    seconds: 0.9,
    track: {
      squash: [0, -0.25, -0.2, -0.15, 0, 0],
      grow: [1, 1.5, 1.5, 1.4, 1, 1],
    },
  },
  doubletake: {
    seconds: 1.4,
    track: {
      yaw: [0, 0.45, 0.45, 0, 0, 0.45, 0.45, 0.45, 0],
      squash: [0, 0, 0, 0, 0.1, -0.15, -0.1, -0.1, 0],
      grow: [1, 1, 1, 1, 1, 1.5, 1.5, 1.4, 1],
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
  stretch: {
    seconds: 1.45,
    track: {
      squash: [0, 0.15, -0.25, -0.25, -0.25, 0.15, 0],
      tilt: [0, 0, -15, 0, 15, 0, 0],
      open: [1, 0, 0, 0, 0, 1, 1],
    },
  },
  sneeze: {
    seconds: 1.35,
    track: {
      squash: [0, -0.1, 0, -0.2, 0.35, -0.1, 0, 0],
      tilt: [0, -5, 0, -15, 15, 0, 0, 0],
      pitch: [0, 0.2, 0.1, 0.4, -0.4, 0, 0, 0],
      open: [1, 0.5, 1, 0, 0, 0, 1, 1],
    },
  },
  roll: {
    seconds: 1.1,
    flips: 1,
    track: {
      x: [0, -10, 0, 12, 9, 0],
      float: [0, 0, -4, -4, 0, 0],
      squash: [0, 0.1, 0, 0, 0.05, 0],
    },
  },
  melt: {
    seconds: 1.45,
    track: {
      squash: [0, -0.1, 0.2, 0.3, 0.35, 0.3, -0.1, 0],
      sag: [0, 0, 1, 1, 1, 1, 0, 0],
      melt: [0, 0, 1, 1, 1, 1, 0, 0],
      ripple: [0, 0, 1, 1, 1, 1, 0, 0],
      slant: [0, 0, -1, -1, -1, -1, 0, 0],
      open: [1, 1, 0.5, 0.5, 0.5, 0.5, 1, 1],
    },
  },
}

export const kicksOf = (
  spec: GestureSpec,
): readonly (readonly [Channel, number])[] => {
  return Object.entries(spec.kick ?? {}) as [Channel, number][]
}
