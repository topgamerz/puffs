import type { GestureSpec } from 'botijo'
import type { MOODS } from './examples/upload.tsx'

export type Stage = keyof typeof MOODS

export interface Trip {
  readonly file: string
  readonly bytes: number
  readonly stage: Stage
  /** From 0 to 1. */
  readonly progress: number
}

const UNITS = [
  { name: 'GB', bytes: 1e9 },
  { name: 'MB', bytes: 1e6 },
  { name: 'KB', bytes: 0 },
] as const

const ROUNDNESS = 0.8
const PACES = [0.2, 0.34, 0.26, 0.1, 0.16, 0.38] as const

const NUMBERS = new Intl.NumberFormat('en', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export const AT_HOME: Trip = {
  file: 'holiday.mp4',
  bytes: 48e6,
  stage: 'ready',
  progress: 0,
}

export const LEAP_BACK: GestureSpec = {
  seconds: 0.7,
  kick: { y: -180, squash: -3.4 },
  flips: -2,
}

/** The same trip some seconds later. No network goes at an even pace. */
export const advance = (trip: Trip, seconds: number): Trip => {
  const pace = PACES[Math.floor(trip.progress * PACES.length)] ?? 1
  const progress = Math.min(1, trip.progress + pace * seconds)

  return { ...trip, progress, stage: progress < 1 ? 'sending' : 'sent' }
}

/** How many times a wheel turns to go along a lane without slipping. */
export const turnsAcross = (lane: number, wheel: number): number => {
  return (lane - wheel) / (wheel * ROUNDNESS * Math.PI)
}

export const weightOf = ({ bytes, stage, progress }: Trip): string => {
  const unit = UNITS.find((candidate) => bytes >= candidate.bytes)!
  const total = bytes / (unit.bytes || 1e3)
  const whole = `${NUMBERS.format(total)} ${unit.name}`

  if (stage === 'ready' || stage === 'sent') return whole

  return `${NUMBERS.format(total * progress)} of ${whole}`
}
