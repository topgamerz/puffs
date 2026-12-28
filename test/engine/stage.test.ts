import { afterEach, expect, test, vi } from 'vitest'
import type { Performer } from '../../src/engine/stage.ts'
import {
  deferFrame,
  enter,
  leave,
  rest,
  takeTurns,
  wake,
} from '../../src/engine/stage.ts'
import type { FakeScreen } from '../helpers.ts'
import { fakeScreen, frames } from '../helpers.ts'

interface Extra extends Performer {
  readonly steps: number[]
}

const cast: Performer[] = []

const hire = (count: number): Extra[] => {
  const extras = Array.from({ length: count }, (): Extra => {
    const steps: number[] = []

    return {
      element: document.createElement('i'),
      steps,
      measure: vi.fn<() => void>(),
      step: (seconds) => steps.push(seconds),
      reveal: vi.fn<() => void>(),
      refresh: vi.fn<() => void>(),
    }
  })

  for (const extra of extras) {
    enter(extra)
    wake(extra)
  }

  cast.push(...extras)

  return extras
}

const total = (steps: readonly number[]): number => {
  return steps.reduce((sum, seconds) => sum + seconds, 0)
}

const open = (): FakeScreen => fakeScreen()

afterEach(() => {
  for (const performer of cast.splice(0)) leave(performer)

  vi.useRealTimers()
})

test('Should move everybody with a single clock', () => {
  open()

  const extras = hire(12)

  expect(vi.getTimerCount()).toBe(1)

  frames(10)

  for (const { steps } of extras) expect(steps).toHaveLength(10)
})

test('Should let a crowd take turns without losing time', () => {
  open()

  const extras = hire(80)

  frames(20)

  for (const { steps } of extras) {
    expect(steps).toHaveLength(10)
    expect(total(steps)).toBeCloseTo(20 / 60, 1)
  }
})

test('Should stagger neighbours without slowing down the rest of the cast', () => {
  open()
  const neighbours = hire(2)
  const [solo] = hire(1)
  takeTurns(neighbours.map(({ element }) => element))

  frames(1)
  expect(neighbours.flatMap(({ steps }) => steps)).toHaveLength(1)
  frames(19)

  for (const { steps } of neighbours) {
    expect(steps).toHaveLength(10)
    expect(total(steps)).toBeCloseTo(total(solo!.steps), 1)
  }
  expect(solo!.steps).toHaveLength(20)
  expect(vi.getTimerCount()).toBe(1)
})

test('Should yield to fast scrolls and resume the same cast without extra clocks', () => {
  open()
  deferFrame()
  expect(vi.getTimerCount()).toBe(0)
  const [extra] = hire(1)
  frames(1)
  for (let i = 0; i < 10; i++) {
    deferFrame()
    frames(1)
  }
  expect(extra!.measure).toHaveBeenCalledTimes(1)
  expect(vi.getTimerCount()).toBe(1)
  frames(1)
  expect(extra!.steps).toHaveLength(2)
  expect(extra!.steps[1]).toBeLessThanOrEqual(0.05)
  deferFrame()
  rest(extra!)
  expect(vi.getTimerCount()).toBe(0)
})

test('Should stop the clock when there is nobody left to move', () => {
  open()

  const [first, second] = hire(2)

  rest(first!)

  expect(vi.getTimerCount()).toBe(1)

  rest(second!)

  expect(vi.getTimerCount()).toBe(0)
})

test('Should not make up for the time it was away', () => {
  open()

  const [extra] = hire(1)

  frames(1)
  vi.advanceTimersByTime(0)
  rest(extra!)
  vi.advanceTimersByTime(60_000)
  wake(extra!)
  frames(1)

  expect(Math.max(...extra!.steps)).toBeLessThanOrEqual(0.05)
})

test('Should skip whoever leaves in the middle of a frame', () => {
  open()

  const [first, second] = hire(2)
  const stop = vi.spyOn(first!, 'step').mockImplementation(() => rest(second!))

  frames(3)

  expect(stop).toHaveBeenCalledTimes(3)
  expect(second!.steps).toHaveLength(0)
})

test('Should tell performers when they are in sight', () => {
  const screen = open()
  const [extra] = hire(1)

  screen.show(true)

  expect(extra!.reveal).toHaveBeenLastCalledWith(true)

  screen.show(false)

  expect(extra!.reveal).toHaveBeenLastCalledWith(false)
})

test('Should take everybody as visible without an observer', () => {
  open()
  vi.stubGlobal('IntersectionObserver', undefined)
  vi.stubGlobal('matchMedia', undefined)

  const [extra] = hire(1)

  expect(extra!.reveal).toHaveBeenCalledWith(true)
})
