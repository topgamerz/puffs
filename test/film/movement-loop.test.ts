import { expect, test } from 'vitest'
import { TAU } from '../../src/core/geometry.ts'
import type { Point } from '../../src/core/types.ts'
import { movementLoop } from '../../src/film/movement-loop.ts'
import type { Outline } from '../../src/render/eyes.ts'

const COUNT = 24
const LAST = 10
const SEAM = 4

const gear = (turn: number, teeth = 4, bend = 0): Outline => {
  return Array.from({ length: COUNT }, (_, index): Point => {
    const angle = (index / COUNT) * TAU
    const radius = 40 + Math.cos(angle * teeth) * 6 + Math.cos(angle) * bend

    return [
      50 + Math.cos(angle + turn) * radius,
      50 + Math.sin(angle + turn) * radius,
    ]
  })
}

const film = (outlineAt: (frame: number) => Outline | ''): (Outline | '')[] => {
  return Array.from({ length: LAST + SEAM + 1 }, (_, frame) => outlineAt(frame))
}

test('Should end a roll on another side that looks the same', () => {
  const roll = film((frame) => gear((Math.min(frame, LAST) / LAST) * (TAU / 4)))
  const { placements, shapes } = movementLoop(roll, LAST, true)
  const turns = placements.map(({ turn }) => turn)

  expect(shapes).toHaveLength(1)
  expect(placements).toHaveLength(LAST + 1)
  expect(turns[0]).toBeCloseTo(0)
  expect(turns.at(-1)).toBeCloseTo(TAU / 4)
  expect(turns.every((turn, at) => !at || turn >= turns[at - 1]!)).toBe(true)
})

test('Should end whole turns away from where it starts', () => {
  const spin = film((frame) => gear((frame / LAST) * TAU * 1.1, 3))
  const { placements, shapes } = movementLoop(spin, LAST, false)
  const turns = placements.map(({ turn }) => (turn - placements[0]!.turn) / TAU)

  expect(shapes).toHaveLength(1)
  expect(turns.at(-1)).toBeCloseTo(1)
  expect(turns[SEAM]).toBeCloseTo((SEAM / LAST) * 1.1 - 0.1)
})

test('Should close an outline that bends', () => {
  const wave = film((frame) => gear(0, 3, frame))
  const { shapes } = movementLoop(wave, LAST, false)

  expect(shapes).toHaveLength(LAST + 1)
  expect(shapes[0]![0]![0]).toBeCloseTo(shapes.at(-1)![0]![0])
})

test('Should leave what is hidden in its place, out of sight', () => {
  const visit = film((frame) => (frame < 5 || frame > 7 ? '' : gear(0)))
  const { placements } = movementLoop(visit, LAST, false)
  const sizes = placements.map(({ stretch }) => stretch[0])

  expect(sizes.filter((size) => size > 0.5)).toHaveLength(3)
  expect(placements.map(({ move }) => Math.round(move[0]))).toEqual(
    placements.map(() => 50),
  )
})
