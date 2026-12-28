import { expect, test } from 'vitest'
import { flight, grab, position, pull, waveAt } from '../../site/src/flight.ts'

const pointer = (x: number, y: number, time: number): PointerEvent => {
  const event = new PointerEvent('pointermove', {
    pointerId: 1,
    clientX: x,
    clientY: y,
  })

  Object.defineProperty(event, 'timeStamp', { value: time })

  return event
}

test('Should let a small wobble pass as a tap', () => {
  const hand = grab(pointer(80, 120, 10))

  pull(hand, pointer(82, 118, 20))

  expect(hand.dragging).toBe(false)

  pull(hand, pointer(110, 90, 40))
  pull(hand, pointer(80, 120, 100))

  expect(hand.dragging).toBe(true)
})

test('Should keep a flying bot under the pointer when caught again', () => {
  const hand = grab(pointer(80, 120, 0), -70, -130)

  pull(hand, pointer(100, 100, 100))

  expect([hand.x, hand.y]).toEqual([-50, -150])
  expect(hand.speed).toBe(-200)

  pull(hand, pointer(102, 99, 100))
  expect(hand.speed).toBe(-200)
})

test('Should fall longer from higher up and keep rising after an upward toss', () => {
  const dropped = flight(0, -120, 0)
  const tossed = flight(0, -120, -550)

  expect(flight(0, -320, 0).impact).toBeGreaterThan(dropped.impact)
  expect(tossed.impact).toBeGreaterThan(dropped.impact)
  expect(tossed.duration).toBeGreaterThan(tossed.impact)
})

test('Should bounce back to the letter from any side', () => {
  const starts = [
    [-40, -450],
    [140, 0],
    [70, 350],
    [0, 0],
  ] as const

  for (const [x, y] of starts) {
    const { frames, duration } = flight(x, y, 0)
    const times = frames.map((frame) => Number(frame.offset) * duration)

    expect(frames[0]!.transform).toBe(position(x, y))
    expect(frames.at(-1)!.transform).toBe('none')
    expect(times[0]).toBe(0)
    expect(times.at(-1)).toBe(duration)
    expect(times.every((time, index) => time > (times[index - 1] ?? -1))).toBe(
      true,
    )
  }
})

test('Should bring in the bots in waves at the same scroll fractions on any screen', () => {
  for (const height of [360, 768, 1080, 2160]) {
    const steps = [-0.1, 0, 0.04, 0.1, 0.18, 0.25, 0.8, 0]

    expect(steps.map((step) => waveAt(step * height, height))).toEqual([
      0, 0, 1, 2, 3, 4, 4, 0,
    ])
  }
})
