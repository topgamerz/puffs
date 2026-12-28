import { expect, test } from 'vitest'
import { PASSWORD } from '../../../site/src/uses/door.ts'
import { doorAt, LAST_CUE, pauseAfter } from '../../../site/src/uses/scene.ts'

const DOORS = Array.from({ length: LAST_CUE + 1 }, (_, cue) => doorAt(cue))

test('Should go through a wrong password before the right one', () => {
  const steps = DOORS.map(({ step }) => step)
  const story = steps.filter((step, cue) => step !== steps[cue - 1])

  expect(story).toEqual([
    'asking',
    'checking',
    'wrong',
    'asking',
    'checking',
    'right',
    'settled',
  ])
})

test('Should write letter by letter', () => {
  const jumps = DOORS.slice(1).map(({ email, password }, cue) => {
    const before = DOORS[cue]!

    return Math.max(
      email.length - before.email.length,
      password.length - before.password.length,
    )
  })

  expect(Math.max(...jumps)).toBe(1)
  expect(DOORS.at(-1)).toMatchObject({
    email: 'julia@example.com',
    password: PASSWORD,
  })
})

test('Should peek at the wrong password, never at the right one', () => {
  const shown = DOORS.filter((door) => door.shown)

  expect(shown.length).toBeGreaterThan(0)
  expect(shown.map(({ password }) => password)).not.toContain(PASSWORD)
})

test('Should last less than twenty seconds and then stop', () => {
  const seconds = DOORS.reduce((sum, _, cue) => sum + pauseAfter(cue), 0)

  expect(seconds).toBeLessThan(20)
  expect(pauseAfter(LAST_CUE)).toBe(0)
})
