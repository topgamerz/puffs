import { expect, test } from 'vitest'
import type { Track } from '../../src/film/track.ts'
import { animationOf, isMoving } from '../../src/film/track.ts'

const LOOP = { seconds: 2, times: [0, 0.25, 0.5, 1] }

const trackOf = (
  numbers: Track['numbers'],
  rest: Partial<Track> = {},
): Track => {
  return {
    attribute: 'opacity',
    numbers,
    tolerance: 0.1,
    write: (frame) => numbers[frame]!.join(' '),
    ...rest,
  }
}

test('Should know what stays still', () => {
  expect(isMoving(trackOf([[1], [1.05], [0.95]]))).toBe(false)
  expect(isMoving(trackOf([[1], [1], [2]]))).toBe(true)
  expect(isMoving(trackOf([[1], [1, 2]]))).toBe(true)
})

test('Should write an animation that never ends', () => {
  const animation = animationOf(trackOf([[0], [1], [0], [0]]), LOOP)

  expect(animation).toMatch(/^<animate attributeName="opacity"/)
  expect(animation).toContain('dur="2s" repeatCount="indefinite"')
  expect(animation).toContain('keyTimes="0;.25;.5;1" values="0;1;0;0"')
})

test('Should put a transform on top of the ones before it', () => {
  const turn = trackOf([[0], [1], [0], [0]], {
    attribute: 'transform',
    type: 'rotate',
  })

  expect(animationOf(turn, LOOP)).toMatch(/^<animateTransform .*type="rotate"/)
  expect(animationOf(turn, LOOP)).not.toContain('additive')
  expect(animationOf(turn, LOOP, true)).toContain('additive="sum"')
})
