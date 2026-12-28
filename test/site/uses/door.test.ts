import { expect, test } from 'vitest'
import type { Door } from '../../../site/src/uses/door.ts'
import {
  CLOSED,
  isInside,
  isReading,
  moodOf,
  nameOf,
  PASSWORD,
  problemOf,
  proceed,
  waitOf,
} from '../../../site/src/uses/door.ts'
import { AWAY, NO, PEEKING } from '../../../site/src/uses/examples/moods.ts'

const ON_EMAIL: Door = { ...CLOSED, field: 'email' }
const ON_PASSWORD: Door = { ...CLOSED, field: 'password' }

test('Should shut its eyes on the password, and peek if it is shown', () => {
  expect(moodOf(CLOSED)).toBe('idle')
  expect(moodOf(ON_EMAIL)).toBe('idle')
  expect(moodOf(ON_PASSWORD)).toBe(AWAY)
  expect(moodOf({ ...ON_PASSWORD, shown: true })).toBe(PEEKING)
})

test('Should react to the answer wherever the visitor is', () => {
  expect(moodOf({ ...ON_PASSWORD, step: 'checking' })).toBe('thinking')
  expect(moodOf({ ...ON_PASSWORD, step: 'wrong' })).toBe(NO)
  expect(moodOf({ ...CLOSED, step: 'right' })).toBe('success')
  expect(moodOf({ ...CLOSED, step: 'settled' })).toBe('idle')
})

test('Should read only what can be seen', () => {
  expect(isReading(CLOSED)).toBe(false)
  expect(isReading(ON_EMAIL)).toBe(true)
  expect(isReading(ON_PASSWORD)).toBe(false)
  expect(isReading({ ...ON_PASSWORD, shown: true })).toBe(true)
  expect(isReading({ ...ON_EMAIL, step: 'checking' })).toBe(false)
})

test('Should ask for an email, then for the password, and then for nothing', () => {
  expect(problemOf(CLOSED)?.field).toBe('email')
  expect(problemOf({ ...CLOSED, email: 'ada' })?.field).toBe('email')
  expect(problemOf({ ...CLOSED, email: 'ada@x.io' })?.field).toBe('password')
  expect(
    problemOf({ ...CLOSED, email: ' ada@x.io ', password: 'x' }),
  ).toBeUndefined()
})

test('Should open to the right password only, and settle after the party', () => {
  const checking: Door = { ...CLOSED, step: 'checking' }
  const wrong = proceed({ ...checking, password: 'sesame' })
  const right = proceed({ ...checking, password: PASSWORD })
  const settled = proceed(right)

  expect([wrong, right, settled].map(({ step }) => step)).toEqual([
    'wrong',
    'right',
    'settled',
  ])
  expect([wrong, right, settled].map(isInside)).toEqual([false, true, true])
  expect(waitOf(checking)).toBeGreaterThan(0)
  expect(waitOf(right)).toBeGreaterThan(0)
  expect(waitOf(wrong)).toBeUndefined()
  expect(waitOf(settled)).toBeUndefined()
})

test('Should greet people by the first part of their email', () => {
  expect(nameOf('ada@example.com')).toBe('ada')
  expect(nameOf(' Grace.Hopper+news@navy.mil')).toBe('grace')
  expect(nameOf('señora_pérez@x.es')).toBe('señora')
  expect(nameOf('@x.es')).toBe('mercury')
})
