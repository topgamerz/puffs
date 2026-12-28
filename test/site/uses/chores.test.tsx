import { act } from 'react'
import { expect, test } from 'vitest'
import { Chores } from '../../../site/src/uses/chores.tsx'
import { bring, place } from './bring.tsx'

const visit = (moving = false) => {
  const page = bring(<Chores />, moving)

  return {
    ...page,
    rows: (): string[] => {
      return Array.from(page.host.querySelectorAll('li'), (row) => {
        return row.textContent
      })
    },
    finish: (chore: string): void => act(() => page.field(chore).click()),
    status: (): string => page.text('[role=status]'),
  }
}

test('Should always have something to do at hand, and put the newest on top', () => {
  const { rows, press, write, status } = visit()

  expect(rows()).toEqual([])
  press('Add')
  press('Add')
  write('Something to do', 'Sing')
  press('Add')

  expect(rows()).toEqual(['Sing', 'Call grandma', 'Water the plants'])
  expect(status()).toBe('3 to do.')
})

test('Should not add nothing', () => {
  const { rows, press, write } = visit()

  write('Something to do', '  ')
  press('Add')

  expect(rows()).toEqual([])
})

test('Should clear the list a moment after everything is done', () => {
  const { rows, press, finish, status, wait } = visit()

  press('Add')
  press('Add')
  finish('Water the plants')
  wait(5)
  expect(rows()).toHaveLength(2)

  finish('Call grandma')
  expect(status()).toBe('All done.')
  wait(1)
  expect(rows()).toHaveLength(2)

  wait(2)
  expect(rows()).toEqual([])
  expect(status()).toBe('')
})

test('Should keep the list if something is left after all', () => {
  const { rows, press, finish, wait } = visit()

  press('Add')
  finish('Water the plants')
  wait(1)
  finish('Water the plants')
  wait(5)

  expect(rows()).toHaveLength(1)
})

test('Should look at what has just arrived, and only for a moment', () => {
  const { host, gaze, press, wait } = visit(true)

  press('Add')
  place(host.querySelector('li span')!, 'left')
  wait(1)
  const looking = gaze()

  wait(2)

  expect(gaze()).toBeGreaterThan(looking + 8)
})

test('Should not lose the focus of somebody who was in the list', () => {
  const { button, field, press, finish, wait } = visit()

  press('Add')
  act(() => field('Water the plants').focus())
  finish('Water the plants')
  wait(3)

  expect(document.activeElement).toBe(button('Add'))
})

test('Should leave the focus alone anywhere else', () => {
  const { field, press, finish, wait } = visit()

  press('Add')
  act(() => field('Something to do').focus())
  finish('Water the plants')
  wait(3)

  expect(document.activeElement).toBe(field('Something to do'))
})
