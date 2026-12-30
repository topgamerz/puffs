import { TAU, lerp } from '../core/geometry.ts'
import type { Eyes } from '../core/traits.ts'
import type { Badge } from '../render/badge.ts'
import type { Glyph } from '../render/glyphs.ts'
import type { Gesture, GestureSpec } from './gestures.ts'
import { CHEER, POKE, SHINE } from './gestures.ts'
import { babble, ease, noise, pace, trace, wave } from './life.ts'
import type { Pose } from './pose.ts'

export type State =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'reading'
  | 'searching'
  | 'working'
  | 'writing'
  | 'speaking'
  | 'waiting'
  | 'confused'
  | 'success'
  | 'error'
  | 'warning'
  | 'sleeping'
  | 'offline'
  | 'happy'
  | 'excited'
  | 'laughing'
  | 'love'
  | 'shy'
  | 'sad'
  | 'scared'
  | 'surprised'
  | 'angry'
  | 'dizzy'

export interface Beat {
  /** Seconds the bot has been alive. */
  readonly time: number
  /** Seconds since the state began. */
  readonly since: number
  /** From 0 to 1, different for each name. Keeps bots out of sync. */
  readonly phase: number
  /** The `level` option, if there is one. */
  readonly level: number | undefined
  /** How many times the body looks the same in one full roll. */
  readonly sides: number
}

/** Receives the pose the bot is heading to and changes it in place. */
export type Motion = (pose: Pose, beat: Beat) => void

export interface StateSpec {
  /** Channels that differ from the resting pose. */
  readonly pose?: Partial<Pose>
  /** Movement on top of the pose. Runs once per frame. */
  readonly motion?: Motion
  /** Turns the eyes into something else, or into another pair of eyes. */
  readonly eyes?: Glyph | Eyes
  /** Default corner sign, which the bot's own `badge` option can change. */
  readonly badge?: Badge
  /** Hex colour that washes over the body, and how much, from 0 to 1. */
  readonly tint?: readonly [color: string, amount: number]
  /** Gesture performed when the state begins, built in or your own. */
  readonly enter?: Gesture | GestureSpec
  /** Gesture repeated while the state lasts, and every how many seconds. */
  readonly every?: readonly [gesture: Gesture | GestureSpec, seconds: number]
  /** Depth and period, in seconds, of the breathing. */
  readonly breath?: readonly [depth: number, period: number]
  /** Second of the motion that best sums it up. Shown when it can't move. */
  readonly still?: number
  /** Whether the bot blinks. Default: `true`. */
  readonly blinks?: boolean
  /** Whether the bot looks around by itself. Default: `false`. */
  readonly glances?: boolean
  /** Whether the bot pays attention to the pointer. Default: `true`. */
  readonly follows?: boolean
}

/** How a body crouches and rises when it turns to something else. */
const PERK = [0.12, -0.08, -0.03, 0]

const sideOf = (step: number): number => (step % 2 ? 1 : -1)

const idle: StateSpec = {
  glances: true,
  motion: (pose, { time }) => {
    pose.tilt += wave(time, 7.2) * 1.4
  },
}

const listening: StateSpec = {
  pose: { grow: 1.12, tilt: 6, pitch: 0.06 },
  still: 0.3,
  motion: (pose, { time, level = 0.4 + wave(time, 1.3) * 0.25 }) => {
    pose.puff += level * 0.05
    pose.ripple += 0.15 + level * 0.9
    pose.glow = 0.1 + level * 0.5
    pose.tilt += wave(time, 3.6) * 2
  },
}

const thinking: StateSpec = {
  follows: false,
  still: 1.1,
  pose: { melt: 0.42, ripple: 0.95, pitch: 0.3 },
  motion: (pose, { time }) => {
    const side = Math.tanh(wave(time, 5.2, 0.12) * 5)

    pose.yaw = side * 0.36
    pose.tilt = side * -5 + wave(time, 2.6) * 1.2
    pose.glow = 0.24 + wave(time, 1.7) * 0.2
  },
}

const reading: StateSpec = {
  follows: false,
  still: 3.65,
  pose: { open: 0.8, grow: 1.14 },
  motion: (pose, { since, phase }) => {
    const [line, along] = pace(since, 1.5)
    const end = 0.2 + noise(line, phase) * 0.35

    pose.yaw = lerp(-0.5, end, Math.floor(along * 5) / 4)
    pose.pitch = 0.04 - (line % 3) * 0.15
    pose.tilt = pose.yaw * 9
    pose.x = pose.yaw * 5
  },
}

const searching: StateSpec = {
  follows: false,
  still: 0.6,
  pose: { grow: 1.2 },
  motion: (pose, { since, phase }) => {
    const [step, along] = pace(since, 1.1)
    const side = sideOf(step)

    pose.yaw = side * (0.34 + noise(step, phase) * 0.26)
    pose.pitch = noise(step + 0.5, phase) * 0.8 - 0.42
    pose.x = side * 5
    pose.tilt = side * 8
    pose.squash += trace(PERK, along)
  },
}

/** Seconds it takes a working bot to roll onto the next side. */
export const ROLL_STEP = 0.7

const working: StateSpec = {
  follows: false,
  still: 0.35,
  pose: { open: 0.54, wide: 1.16, grow: 1.1, pitch: -0.08 },
  motion: (pose, { time, since, sides }) => {
    const step = Math.floor(since / ROLL_STEP)
    const progress = since / ROLL_STEP - step
    const push = Math.sin(ease(progress * 2.4) * Math.PI)

    pose.yaw = wave(time, 4 * ROLL_STEP) * 0.14
    pose.squash += push * 0.07
    pose.float -= push * 1.6

    if (sides > 1) {
      pose.roll = ((step + ease(progress * 2)) * TAU) / sides

      return
    }

    const side = sideOf(step)

    pose.tilt = side * 8
    pose.x = side * 1.6
  },
}

const writing: StateSpec = {
  follows: false,
  still: 1.3,
  pose: { puff: 0.92, open: 0.7, grow: 1.1, pitch: -0.24 },
  motion: (pose, { since, phase }) => {
    const [key, along] = pace(since, 0.22)
    const column = key % 13
    const isBack = column > 10

    pose.x = isBack ? -8 : column * 1.7 - 8
    pose.yaw = pose.x * 0.04
    pose.tilt = isBack ? -8 : 4
    pose.squash += noise(key, phase) * 0.27 * (1 - ease(along * 2))
  },
}

const speaking: StateSpec = {
  still: 0.52,
  motion: (pose, { time, level = babble(time) }) => {
    pose.squash += 0.05 - level * 0.19
    pose.float -= level * 2.4
    pose.ripple += level * 0.35
    pose.glow = level * 0.3
    pose.pitch += level * 0.05
    pose.yaw = wave(time, 5.3) * 0.17
    pose.tilt = wave(time, 3.1) * 3.4
  },
}

const waiting: StateSpec = {
  enter: 'hop',
  every: ['hop', 2.7],
  still: 0.5,
  pose: { grow: 1.18, pitch: 0.04 },
  motion: (pose, { time }) => {
    pose.tilt = Math.tanh(wave(time, 3.4) * 4) * 8
  },
}

const confused: StateSpec = {
  still: 1,
  pose: { grow: 1.14, pitch: 0.14 },
  motion: (pose, { since }) => {
    const [step, along] = pace(since, 2)
    const side = sideOf(step)

    pose.tilt = side * 13
    pose.wink = side * 0.5
    pose.squash += trace(PERK, along)
  },
}

const success: StateSpec = {
  enter: CHEER,
  every: [SHINE, 2.9],
  still: 0.36,
  pose: { arc: 1 },
  motion: (pose, { time }) => {
    const bounce = Math.abs(wave(time, 1.3))

    pose.float -= bounce * 3.4
    pose.squash += (0.45 - bounce) * 0.06
    pose.tilt = wave(time, 2.6) * 4
  },
}

const error: StateSpec = {
  enter: 'shake',
  eyes: 'cross',
  blinks: false,
  still: 0.55,
  pose: { sag: 0.7, tilt: -7 },
  motion: (pose, { time, phase }) => {
    const glitch = noise(Math.floor(time * 3.2), phase) > 0.76

    pose.x += glitch ? wave(time, 0.07) * 1.7 : 0
    pose.tilt += glitch ? wave(time, 0.09) * 2.4 : 0
  },
}

const warning: StateSpec = {
  badge: 'warning',
  enter: 'shake',
  still: 0.4,
  pose: { slant: -0.52, grow: 1.12, open: 0.94 },
  motion: (pose, { time }) => {
    const check = wave(time, 3.2)

    pose.yaw = check * 0.32
    pose.tilt = check * -6
    pose.glow = 0.2 + wave(time, 0.8) * 0.18
  },
}

const sleeping: StateSpec = {
  follows: false,
  blinks: false,
  breath: [0.045, 4.6],
  still: 1.15,
  pose: { arc: -1, sag: 1, squash: 0.05, tilt: 7, pitch: -0.12 },
  motion: (pose, { time }) => {
    pose.tilt += wave(time, 9.2) * 1.6
  },
}

const offline: StateSpec = {
  blinks: false,
  follows: false,
  breath: [0, 1],
  tint: ['#8b909c', 0.94],
  pose: { open: 0, wide: 1.2, sag: 0.6, squash: 0.03, pitch: -0.12, glint: 0 },
}

const happy: StateSpec = {
  enter: 'hop',
  still: 0.3,
  pose: { arc: 1 },
  motion: (pose, { time }) => {
    pose.tilt = wave(time, 1.5) * 6
    pose.x = wave(time, 1.5) * 1.8
    pose.float -= Math.abs(wave(time, 1.5)) * 2.4
  },
}

const excited: StateSpec = {
  enter: CHEER,
  every: ['spin', 5],
  eyes: 'star',
  blinks: false,
  still: 0.2,
  motion: (pose, { time, phase }) => {
    const [step, along] = pace(time, 0.42)
    const leap = Math.sin(along * Math.PI) * (0.6 + noise(step, phase) * 0.5)

    pose.float -= leap * 9
    pose.squash += 0.1 - leap * 0.2
    pose.tilt = sideOf(step) * 7
    pose.grow = 1.1 + leap * 0.2
  },
}

const laughing: StateSpec = {
  eyes: 'chevron',
  blinks: false,
  still: 0.7,
  motion: (pose, { time }) => {
    const [, along] = pace(time, 3)
    const force = trace([0.2, 1, 1, 1, 0.8, 0.6, 0.2], along)
    const ha = wave(time, 0.23) * force

    pose.squash += ha * 0.22
    pose.float -= (1 + ha) * 5 * force
    pose.tilt = trace([4, -8, -8, 6, 7, 4, 4], along)
    pose.pitch = pose.tilt * -0.03
  },
}

const love: StateSpec = {
  enter: 'hop',
  eyes: 'heart',
  blinks: false,
  still: 0.2,
  motion: (pose, { time }) => {
    const beat = Math.max(0, wave(time, 0.86)) ** 3

    pose.grow = 1.12 + beat * 0.2
    pose.puff += beat * 0.035
    pose.glow = beat * 0.35
    pose.tilt = wave(time, 3.4) * 6
  },
}

const shy: StateSpec = {
  follows: false,
  tint: ['#ff7f9f', 0.8],
  still: 0.4,
  pose: { puff: 0.93 },
  motion: (pose, { since }) => {
    const [step, along] = pace(since, 4)
    const side = sideOf(step)
    const away = trace([1, 1, 1, 1, 0.1, 0, 1, 1, 1], along)
    const hide = trace([0, 0, 0, 0, 0, 0, 1, 1, 0], along)

    pose.yaw = side * 0.42 * away
    pose.pitch = 0.08 - away * 0.3
    pose.tilt = (side * 9 + wave(since, 1) * 4) * away
    pose.grow = 1.3 - away * 0.2
    pose.squash += hide * 0.16
    pose.open = 1 - hide
  },
}

const sad: StateSpec = {
  breath: [0.024, 4.4],
  still: 0.7,
  pose: {
    slant: -0.95,
    grow: 1.12,
    pitch: -0.2,
    sag: 0.9,
    squash: 0.03,
    glint: 0,
  },
  motion: (pose, { time }) => {
    pose.tilt = wave(time, 5.4) * 3
    pose.yaw = wave(time, 5.4) * 0.12
  },
}

const scared: StateSpec = {
  enter: 'gasp',
  every: ['gasp', 3.1],
  tint: ['#e9edf7', 0.6],
  still: 1.65,
  pose: { grow: 1.36, puff: 0.88, squash: 0.08 },
  motion: (pose, { time, phase }) => {
    const [step] = pace(time, 0.8)

    pose.x += wave(time, 0.11) * 18
    pose.yaw = noise(step, phase) * 1.1 - 0.55
    pose.tilt = pose.yaw * -9
  },
}

const surprised: StateSpec = {
  enter: 'hop',
  still: 0.2,
  pose: { grow: 1.34, wide: 1.12, squash: -0.07, pitch: 0.05 },
  motion: (pose, { time }) => {
    pose.x += wave(time, 0.12) * 0.3
  },
}

const angry: StateSpec = {
  enter: POKE,
  tint: ['#f5333f', 0.86],
  still: 0.3,
  pose: { slant: 1, open: 0.9, wide: 1.2, grow: 1.1, glint: 0 },
  motion: (pose, { time }) => {
    const huff = Math.max(0, wave(time, 1.1))

    pose.x += wave(time, 0.085) * 0.6
    pose.puff += huff * 0.045
    pose.squash += huff * 0.03
  },
}

const dizzy: StateSpec = {
  enter: 'spin',
  eyes: 'swirl',
  follows: false,
  blinks: false,
  still: 0.35,
  pose: { ripple: 0.7 },
  motion: (pose, { time }) => {
    pose.tilt = wave(time, 2.4) * 9
    pose.x = wave(time, 2.4, 0.25) * 2.8
    pose.yaw = wave(time, 3.1) * 0.24
  },
}

export const STATES: Readonly<Record<State, StateSpec>> = {
  idle,
  listening,
  thinking,
  reading,
  searching,
  working,
  writing,
  speaking,
  waiting,
  confused,
  success,
  error,
  warning,
  sleeping,
  offline,
  happy,
  excited,
  laughing,
  love,
  shy,
  sad,
  scared,
  surprised,
  angry,
  dizzy,
}
