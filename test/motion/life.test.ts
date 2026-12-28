import { expect, test } from 'vitest'
import {
  babble,
  blinkAt,
  ease,
  glanceAt,
  pace,
  trace,
} from '../../src/motion/life.ts'

const seconds = (total: number, step = 1 / 60): number[] => {
  return Array.from({ length: total / step }, (_, index) => index * step)
}

test('Should ease between 0 and 1 and stay there', () => {
  expect(ease(-1)).toBe(0)
  expect(ease(0.5)).toBe(0.5)
  expect(ease(4)).toBe(1)
})

test('Should go through every value and stop at each one', () => {
  const values = [0, 10, 10, 4]

  expect(trace(values, 0)).toBe(0)
  expect(trace(values, 1 / 6)).toBeCloseTo(5)
  expect(trace(values, 1 / 3)).toBeCloseTo(10)
  expect(trace(values, 1 / 2)).toBe(10)
  expect(trace(values, 1)).toBe(4)
})

test('Should take its time over steps that are never the same', () => {
  const walk = seconds(4).map((time) => pace(time, 0.5))
  const lengths = [0, 1, 2, 3].map((step) => {
    return walk.filter(([current]) => current === step).length
  })

  for (const [index, [step, progress]] of walk.entries()) {
    const [before] = walk[index - 1] ?? [0]

    expect(step - before).toBeOneOf([0, 1])
    expect(progress).toBeGreaterThanOrEqual(0)
    expect(progress).toBeLessThan(1)
  }

  expect(Math.max(...lengths)).toBeGreaterThan(Math.min(...lengths) * 1.3)
})

test('Should blink every few seconds with the eyes open in between', () => {
  const lids = seconds(60).map((time) => blinkAt(time, 0.3))
  const closed = lids.filter((lid) => lid > 0.5).length / lids.length
  const blinks = lids.filter((lid, index) => {
    return lid > 0.5 && (lids[index - 1] ?? 0) <= 0.5
  })

  expect(Math.max(...lids)).toBeGreaterThan(0.8)
  expect(closed).toBeLessThan(0.08)
  expect(blinks.length).toBeGreaterThan(10)
  expect(blinks.length).toBeLessThan(40)
})

test('Should not make two bots blink at once', () => {
  const first = seconds(30).map((time) => blinkAt(time, 0.1))
  const second = seconds(30).map((time) => blinkAt(time, 0.8))

  expect(first).not.toEqual(second)
})

test('Should glance around without leaving the eyes', () => {
  const glances = seconds(120, 0.5).map((time) => glanceAt(time, 0.4))
  const still = glances.filter(([x, y]) => x === 0 && y === 0)

  expect(still.length).toBeGreaterThan(20)
  expect(still.length).toBeLessThan(glances.length - 20)

  for (const [x, y] of glances) {
    expect(Math.abs(x)).toBeLessThanOrEqual(1)
    expect(Math.abs(y)).toBeLessThanOrEqual(1)
  }
})

test('Should babble in phrases, with pauses to breathe', () => {
  const voice = seconds(30).map(babble)

  expect(Math.max(...voice)).toBeGreaterThan(0.7)
  expect(Math.max(...voice)).toBeLessThan(1.2)
  expect(voice.filter((level) => level < 0.02).length).toBeGreaterThan(100)
})
