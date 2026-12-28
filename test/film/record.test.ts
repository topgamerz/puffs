// @vitest-environment node
import { expect, test } from 'vitest'
import type { Puppet } from '../../src/engine/posture.ts'
import { direct } from '../../src/engine/puppet.ts'
import { middleOf } from '../../src/film/outline.ts'
import type { Film } from '../../src/film/record.ts'
import { record } from '../../src/film/record.ts'
import type { Outline } from '../../src/render/eyes.ts'

const film = (options = {}, seconds = 2): Film => {
  return record({ id: 'id', options: { name: 'ada', ...options }, seconds })
}

const eyeOf = ({ frames }: Film): number => {
  return (frames[0]!.eyeL!.d as Outline)[0]![0]
}

test('Should last a loop and a bit more to close it', () => {
  const { times, frames, seconds } = film()

  expect(seconds).toBe(2)
  expect(frames).toHaveLength(times.length)
  expect(times).toContain(1)
  expect(times[0]).toBe(0)
  expect(times.at(-1)).toBeCloseTo(1.2)
  expect(times.every((time, at) => !at || time > times[at - 1]!)).toBe(true)
})

test('Should leave out the frames that add nothing', () => {
  expect(film({ state: 'offline' }, 4).frames.length).toBeLessThan(50)
  expect(film({ state: 'working' }, 4).frames.length).toBeGreaterThan(80)
})

test('Should keep outlines as points', () => {
  const [first] = film().frames

  expect((first!.skin!.d as Outline)[0]).toHaveLength(2)
})

test('Should always film the same', () => {
  expect(film({ state: 'dizzy' })).toEqual(film({ state: 'dizzy' }))
})

test('Should film a bot that is not meant to move, at its usual speed', () => {
  expect(film({ animate: false, speed: 0 })).toEqual(film())
})

test('Should turn to where it is told to look', () => {
  const left = film({ lookAt: { x: -900, y: 32 } })
  const right = film({ lookAt: { x: 900, y: 32 } })

  expect(eyeOf(right) - eyeOf(left)).toBeGreaterThan(5)
})

test('Should film a bot that turns into another one', () => {
  const { frames } = record({
    id: 'id',
    options: { name: 'ada', shape: 'circle' },
    seconds: 3,
    cues: [
      {
        at: 1,
        run: (puppet) => direct(puppet, { name: 'ada', shape: 'star' }),
      },
    ],
  })
  const bumps = frames.map(({ skin }) => {
    const outline = skin!.d as Outline
    const [x, y] = middleOf(outline)
    const reaches = outline.map((spot) => Math.hypot(spot[0] - x, spot[1] - y))

    return Math.max(...reaches) / Math.min(...reaches)
  })

  expect(bumps[0]).toBeLessThan(1.2)
  expect(bumps.at(-1)).toBeGreaterThan(1.4)
})

test('Should follow the script', () => {
  const seen: number[] = []
  const paint = (puppet: Puppet) => {
    seen.push(puppet.time)
    direct(puppet, { name: 'ada', color: 'rose' })
  }
  const { frames } = record({
    id: 'id',
    options: { name: 'ada', color: 'sky' },
    seconds: 3,
    cues: [{ at: 1, run: paint }],
  })
  const colors = frames.map(({ base }) => base!['stop-color'])

  expect(seen).toHaveLength(1)
  expect(new Set(colors).size).toBeGreaterThan(5)
  expect(colors[0]).not.toBe(colors.at(-1))
})
