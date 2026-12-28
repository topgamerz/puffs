import type { StateSpec } from 'botijo'
import { defineState } from 'botijo'

export interface Person {
  readonly name: string
  readonly line: string
  /** Milliseconds this person takes to turn to whoever starts to speak. */
  readonly delay: number
  /** How this person listens. No two nod at the same time. */
  readonly listening: StateSpec
}

const PAUSE = 0.7

const attentive = (seconds: number): StateSpec => {
  return defineState({ from: 'idle', glances: false, every: ['nod', seconds] })
}

export const PEOPLE: readonly Person[] = [
  {
    name: 'noor',
    line: 'Can everybody hear me?',
    delay: 260,
    listening: attentive(7.3),
  },
  {
    name: 'leo',
    line: 'We can hear you. We can’t see you.',
    delay: 90,
    listening: attentive(4.1),
  },
  {
    name: 'anna',
    line: 'Nobody has a camera today.',
    delay: 180,
    listening: attentive(9.7),
  },
  {
    name: 'greta',
    line: 'I do. I am still in my pyjamas.',
    delay: 140,
    listening: attentive(5.9),
  },
  {
    name: 'nina',
    line: 'You look great to me.',
    delay: 320,
    listening: attentive(13.1),
  },
  {
    name: 'zack',
    line: 'Sorry, I was on mute.',
    delay: 220,
    listening: attentive(11.3),
  },
]

/** Whose turn it is after a number of beats: each one talks, then rests. */
export const turnAt = (beat: number) => {
  const speaker = Math.floor(beat / 2) % PEOPLE.length
  const talking = beat % 2 === 0
  const { length } = PEOPLE[speaker]!.line

  return { speaker, talking, seconds: talking ? 1.3 + length * 0.05 : PAUSE }
}

export const beatOf = (speaker: number): number => speaker * 2
