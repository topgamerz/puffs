import { attentionWithin } from '../drawing.ts'
import type { Puppet } from '../engine/posture.ts'
import { advance, createPuppet, frameOf, rigOf } from '../engine/puppet.ts'
import type { BotijoOptions } from '../options.ts'
import type { Outline } from '../render/eyes.ts'
import type { Frame } from '../render/nodes.ts'
import type { Rig } from '../render/rig.ts'
import { isStraight } from './straight.ts'

/** Something that happens at some second of a film. */
export interface Cue {
  readonly at: number
  readonly run: (puppet: Puppet) => void
}

export interface Scene {
  /** Goes before the ids of the drawing, which have to be unique. */
  readonly id: string
  readonly options: BotijoOptions
  /** How long it takes to start over. */
  readonly seconds: number
  readonly cues?: readonly Cue[]
}

export interface Film {
  readonly rig: Rig
  readonly seconds: number
  /** When each frame is shown. It ends at 1, and a few more close the loop. */
  readonly times: readonly number[]
  readonly frames: readonly Frame<Outline>[]
}

interface Shot {
  readonly step: number
  readonly puppet: Puppet
}

const STEPS = 30
const WARM_UP = 1
const SEAM = 0.4 * STEPS
const LONGEST = 8

/** Nobody watches while a film is recorded. */
const STAND_IN = {
  innerHTML: '',
  querySelectorAll: () => [],
} as unknown as Element

const keep = (outline: Outline): Outline => outline

/** A bot as it is now. The engine changes its pose and its form in place. */
const freeze = (puppet: Puppet): Puppet => {
  return { ...puppet, pose: { ...puppet.pose }, form: { ...puppet.form } }
}

const step = (puppet: Puppet): void => {
  advance(puppet, 1 / STEPS, () => undefined)
}

const play = (puppet: Puppet, count: number, cues: readonly Cue[]): Shot[] => {
  return Array.from({ length: count }, (_, index) => {
    for (const cue of cues) {
      if (Math.round(cue.at * STEPS) === index) cue.run(puppet)
    }

    step(puppet)

    return { step: index, puppet: freeze(puppet) }
  })
}

/** Leaves out the shots that a straight line between others can replace. */
const cut = (shots: readonly Shot[], length: number): Shot[] => {
  let last = shots[0]!

  return shots.filter((shot, index) => {
    const next = shots[index + 1]
    const isSeam = index <= SEAM || index >= length
    const span = index + 1 - last.step
    const amount = (index - last.step) / span
    const isSpare =
      !isSeam &&
      span <= LONGEST &&
      isStraight(last.puppet, shot.puppet, next!.puppet, amount)

    if (!isSpare) last = shot

    return !isSpare
  })
}

/** Records a bot with the engine that moves it on a page. */
export const record = ({ id, options, seconds, cues = [] }: Scene): Film => {
  const alive: BotijoOptions = { ...options, animate: true, speed: 1 }
  const puppet = createPuppet(STAND_IN, alive, id)
  const length = Math.round(seconds * STEPS)

  puppet.attention = attentionWithin(options)
  puppet.time += WARM_UP
  puppet.since += WARM_UP

  for (let index = 0; index < WARM_UP * STEPS; index++) step(puppet)

  const shots = cut(play(puppet, length + SEAM + 1, cues), length)

  return {
    rig: rigOf(puppet),
    seconds,
    times: shots.map((shot) => shot.step / length),
    frames: shots.map((shot) => frameOf(shot.puppet, keep)),
  }
}
