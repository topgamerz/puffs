import type { Door, Field } from './door.ts'
import { CLOSED, PASSWORD } from './door.ts'

/** Something that happens at the door, and the seconds that go before it. */
type Cue = readonly [seconds: number, change: Partial<Door>]

const RHYTHM = [0.1, 0.15, 0.09, 0.12, 0.08, 0.17] as const

const written = (field: Field, text: string): readonly Cue[] => {
  return Array.from(text, (_, index) => {
    const seconds = RHYTHM[index % RHYTHM.length]!

    return [seconds, { [field]: text.slice(0, index + 1) }]
  })
}

const CUES: readonly Cue[] = [
  [0, { field: 'email' }],
  [0.5, {}],
  ...written('email', 'julia@example.com'),
  [0.6, { field: 'password' }],
  [0.6, {}],
  ...written('password', 'sesame'),
  [0.8, { shown: true }],
  [1.5, { step: 'checking', field: undefined }],
  [1.1, { step: 'wrong' }],
  [2.4, { step: 'asking', field: 'password', password: '', shown: false }],
  [0.5, {}],
  ...written('password', PASSWORD),
  [0.5, { step: 'checking', field: undefined }],
  [1.1, { step: 'right' }],
  [4, { step: 'settled' }],
]

export const LAST_CUE = CUES.length

/** Seconds to wait before moving on from a cue. */
export const pauseAfter = (cue: number): number => CUES[cue]?.[0] ?? 0

/** How the door is once a number of things have happened. */
export const doorAt = (cue: number): Door => {
  const changes = CUES.slice(0, cue).map(([, change]) => change)

  return Object.assign({}, CLOSED, ...changes) as Door
}
