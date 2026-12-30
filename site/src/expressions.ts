import type { Gesture, Pose, State, StateSpec } from 'botijo'

/** What a botijo does in each state. */
export const STATES: Readonly<Record<State, string>> = {
  idle: 'Breathes, blinks and looks around.',
  listening: 'Perks up and pulses with your voice.',
  thinking: 'Goes soft and stares into space.',
  reading: 'Follows each line across the page.',
  searching: 'Looks here, there and everywhere.',
  working: 'Gets its head down and gets to work.',
  writing: 'Types away, line after line.',
  speaking: 'Bounces with every syllable.',
  waiting: 'Hops until you answer.',
  confused: 'Tilts its head, one eye half closed.',
  success: 'Cheers, then keeps beaming.',
  error: 'Slumps with crossed eyes.',
  warning: 'Looks both ways with a worried frown.',
  sleeping: 'Sinks and breathes slowly.',
  offline: 'Loses its colour.',
  happy: 'Sways from side to side.',
  excited: 'Bounces with stars in its eyes.',
  laughing: 'Laughs with both eyes shut tight.',
  love: 'Heart eyes, heartbeat included.',
  shy: 'Blushes, looks away and peeks back.',
  sad: 'Droops and looks down.',
  scared: 'Turns pale and trembles.',
  surprised: 'Jumps with its eyes wide open.',
  angry: 'Turns red and fumes.',
  dizzy: 'Sees spirals.',
}

interface Group {
  readonly name: string
  readonly states: readonly State[]
}

/** Every state, by what you would use it for. */
export const GROUPS: readonly Group[] = [
  {
    name: 'Feelings',
    states: [
      'happy',
      'excited',
      'laughing',
      'love',
      'shy',
      'sad',
      'scared',
      'surprised',
      'angry',
      'dizzy',
    ],
  },
  {
    name: 'At work',
    states: [
      'listening',
      'thinking',
      'reading',
      'searching',
      'working',
      'writing',
      'speaking',
      'waiting',
    ],
  },
  {
    name: 'Status',
    states: [
      'success',
      'error',
      'warning',
      'confused',
      'idle',
      'sleeping',
      'offline',
    ],
  },
]

interface Move {
  readonly does: string
  /** The moment that sums it up, for a bot that does not move. */
  readonly still: StateSpec
  /** Does it over and over. */
  readonly loop: StateSpec
}

const moveOf = (
  gesture: Gesture,
  does: string,
  peak: Partial<Pose>,
  period = 1.8,
): Move => {
  return {
    does,
    still: {
      motion: (pose, { time }) => {
        if (!time) Object.assign(pose, peak)
      },
    },
    loop: { enter: gesture, every: [gesture, period] },
  }
}

/**
 * One gesture for each thing to say. `pop` is not here: it is how a botijo
 * arrives, not something it says.
 */
export const MOVES = {
  hop: moveOf('hop', 'Says hi with a little jump.', {
    float: -9,
    squash: -0.07,
  }),
  nod: moveOf('nod', 'Says yes.', { pitch: -0.48, squash: 0.06 }),
  shake: moveOf('shake', 'Says no.', { yaw: -0.8, x: -4 }),
  wink: moveOf('wink', 'Just between you and me.', { wink: 1, tilt: 6 }),
  gasp: moveOf('gasp', 'Can’t believe its eyes.', { grow: 1.5, squash: -0.12 }),
  sigh: moveOf(
    'sigh',
    'Takes a deep breath and lets it all out.',
    { sag: 1.2, squash: 0.12, puff: 0.95, pitch: -0.2, open: 0 },
    2.4,
  ),
  spin: moveOf('spin', 'Shows off with a twirl.', {
    yaw: 1.15,
    squash: -0.05,
  }),
  flip: moveOf('flip', 'Celebrates, and sticks the landing.', {
    tilt: 150,
    float: -6,
  }),
} satisfies Record<Exclude<Gesture, 'pop'>, Move>

export type Verb = keyof typeof MOVES

export const VERBS = Object.keys(MOVES) as readonly Verb[]
