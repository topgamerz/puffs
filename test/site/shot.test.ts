import type { State } from 'botijo'
import { CATALOG, poseOf } from 'botijo'
import { expect, test } from 'vitest'
import { closeUps } from '../../site/src/shot.ts'
import type { Spot } from '../helpers.ts'
import { boxOf } from '../helpers.ts'

const NAMES = ['', 'ada', 'grace', 'hedy', 'linus', 'margaret', 'Ñandú', '🏺']
const WIDTH = 100
const HEIGHT = 80

const cameraOf = (shot: object) => {
  const { '--x': x, '--y': y, '--zoom': zoom } = shot as Record<string, string>

  return { x: Number(x), y: Number(y), zoom: Number(zoom) }
}

test.each(NAMES)(
  'Should have the eyes and the badge of "%s" in shot',
  (name) => {
    for (const [index, shot] of closeUps(name, CATALOG.state).entries()) {
      const { x, y, zoom } = cameraOf(shot)
      const { eyes, badge } = poseOf({ name, state: CATALOG.state[index]! })
      const spots: Spot[] = eyes.flat()

      if (badge) {
        const { center, radius } = badge

        spots.push([center[0] - radius, center[1] - radius])
        spots.push([center[0] + radius, center[1] + radius])
      }

      const { left, right, top, bottom } = boxOf(
        spots.map(([across, down]) => [
          WIDTH / 2 + (across - x) * zoom,
          HEIGHT / 2 + (down - y) * zoom,
        ]),
      )

      expect(zoom).toBeGreaterThan(1)
      expect(Math.min(left, top)).toBeGreaterThan(0)
      expect(right).toBeLessThan(WIDTH)
      expect(bottom).toBeLessThan(HEIGHT)
    }
  },
)

/** How far down the eyes of a bot are in its frame. */
const heightOf = (state: State): number => {
  const { y } = cameraOf(closeUps('ada', [state])[0]!)

  return boxOf(poseOf({ name: 'ada', state }).eyes.flat()).y - y
}

test('Should tell apart a bot that looks away from one that looks ahead', () => {
  expect(heightOf('thinking')).toBeLessThan(heightOf('idle'))
  expect(heightOf('writing')).toBeGreaterThan(heightOf('idle'))
})
