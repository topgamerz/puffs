import { expect, test } from 'vitest'
import { beatOf, PEOPLE, turnAt } from '../../../site/src/uses/people.ts'

test('Should give the floor to everybody in turn, with a rest in between', () => {
  const turns = Array.from({ length: PEOPLE.length * 2 }, (_, beat) => {
    return turnAt(beat)
  })
  const speaking = turns.filter(({ talking }) => talking)

  expect(speaking.map(({ speaker }) => speaker)).toEqual([0, 1, 2, 3, 4, 5])
  expect(turns.map(({ talking }) => talking).slice(0, 4)).toEqual([
    true,
    false,
    true,
    false,
  ])
  expect(turnAt(turns.length)).toEqual(turns[0])
})

test('Should start to talk as soon as somebody is given the floor', () => {
  const speakers = PEOPLE.map((_, index) => turnAt(beatOf(index)))

  expect(speakers.map(({ speaker }) => speaker)).toEqual([0, 1, 2, 3, 4, 5])
  expect(speakers.every(({ talking }) => talking)).toBe(true)
})

test('Should leave time to read each line', () => {
  for (const [index, { line }] of PEOPLE.entries()) {
    const { seconds } = turnAt(beatOf(index))

    expect(line.length / seconds).toBeLessThan(15)
  }
})

test('Should make everybody turn and nod in their own time', () => {
  const delays = new Set(PEOPLE.map(({ delay }) => delay))
  const nods = new Set(PEOPLE.map(({ listening }) => listening.every![1]))

  expect(delays.size).toBe(PEOPLE.length)
  expect(nods.size).toBe(PEOPLE.length)
})
