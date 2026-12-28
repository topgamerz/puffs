import { TAU, lerp } from '../core/geometry.ts'

export const wave = (time: number, period: number, offset = 0): number => {
  return Math.sin((time / period + offset) * TAU)
}

export const noise = (step: number, phase: number): number => {
  const value = Math.sin(step * 127.1 + phase * 311.7) * 43758.5453

  return value - Math.floor(value)
}

export const ease = (progress: number): number => {
  const t = Math.min(1, Math.max(0, progress))

  return t * t * (3 - 2 * t)
}

/** Goes from value to value. `progress` is 0 on the first, 1 on the last. */
export const trace = (values: readonly number[], progress: number): number => {
  const way = progress * (values.length - 1)
  const step = Math.floor(way)
  const from = values[step]!

  return lerp(from, values[step + 1] ?? from, ease(way - step))
}

/** Splits time into steps. Some last longer than others, so nothing ticks. */
export const pace = (
  time: number,
  seconds: number,
): readonly [step: number, progress: number] => {
  const way = time / seconds + wave(time, seconds * 4) * 0.25
  const step = Math.floor(way)

  return [step, way - step]
}

const BLINK_EVERY = 3.6
const BLINK_HALF = 0.085

/** How shut the eyes are at a moment of a blink. */
export const lidAt = (elapsed: number): number => {
  return Math.max(0, 1 - Math.abs(elapsed - BLINK_HALF) / BLINK_HALF)
}

export const blinkAt = (time: number, phase: number): number => {
  const step = Math.floor(time / BLINK_EVERY)
  const elapsed =
    time - step * BLINK_EVERY - noise(step, phase) * (BLINK_EVERY - 0.8)
  const twice = noise(step + 0.5, phase) > 0.78

  return Math.max(lidAt(elapsed), twice ? lidAt(elapsed - 0.27) : 0)
}

const GLANCE_EVERY = 2.3

export const glanceAt = (
  time: number,
  phase: number,
): readonly [x: number, y: number] => {
  const step = Math.floor(time / GLANCE_EVERY + phase)

  if (noise(step, phase) < 0.5) return [0, 0]

  return [
    noise(step + 0.25, phase) * 1.7 - 0.85,
    noise(step + 0.75, phase) * 1.1 - 0.6,
  ]
}

export const babble = (time: number): number => {
  const phrase = ease(wave(time, 3.1) * 1.4 + 0.95)
  const syllable =
    0.36 +
    0.34 * wave(time, 0.21) +
    0.24 * wave(time, 0.34, 0.3) +
    0.18 * wave(time, 0.13, 0.7)

  return Math.max(0, syllable) * phrase
}
