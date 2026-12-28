import type { State, StateSpec } from 'botijo'
import { AWAY, PEEKING } from './examples/moods.ts'
import { MOODS } from './examples/sign-in.tsx'

export type Field = 'email' | 'password'

/** What the bot is waiting for. It settles once the party is over. */
export type Step = keyof typeof MOODS | 'settled'

export interface Door {
  readonly email: string
  readonly password: string
  /** Whether the password can be read. */
  readonly shown: boolean
  readonly step: Step
  /** Where somebody is. */
  readonly field?: Field | undefined
}

export interface Problem {
  readonly field: Field
  readonly text: string
}

export const KEEPER = 'mercury'
export const PASSWORD = 'botijo'

export const CLOSED: Door = {
  email: '',
  password: '',
  shown: false,
  step: 'asking',
}

const WAITS: Partial<Readonly<Record<Step, number>>> = {
  checking: 1100,
  right: 4000,
}

export const moodOf = ({ step, field, shown }: Door): State | StateSpec => {
  if (step === 'settled') return 'idle'
  if (step !== 'asking' || field !== 'password') return MOODS[step]

  return shown ? PEEKING : AWAY
}

/** Whether the bot can see what is being written. */
export const isReading = ({ step, field, shown }: Door): boolean => {
  if (step !== 'asking' || !field) return false

  return field === 'email' || shown
}

export const isInside = ({ step }: Door): boolean => {
  return step === 'right' || step === 'settled'
}

export const nameOf = (email: string): string => {
  return /^[^\s@.+_-]+/.exec(email.trim().toLowerCase())?.[0] ?? KEEPER
}

/** What is missing before anything can be checked. */
export const problemOf = ({ email, password }: Door): Problem | undefined => {
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
    return { field: 'email', text: 'Try an email like ada@example.com.' }
  }

  if (password) return undefined

  return { field: 'password', text: `Use ${PASSWORD} as the password.` }
}

/** Milliseconds until the door moves on by itself. */
export const waitOf = ({ step }: Door): number | undefined => WAITS[step]

/** What comes next when nobody touches anything. */
export const proceed = (door: Door): Door => {
  if (door.step === 'right') return { ...door, step: 'settled' }

  return { ...door, step: door.password === PASSWORD ? 'right' : 'wrong' }
}
