import { act } from 'react'
import { expect, test } from 'vitest'
import { Tour } from '../../../site/src/uses/tour.tsx'
import { bring, place } from './bring.tsx'

const visit = (moving = false) => {
  const page = bring(<Tour />, moving)
  const screen = page.host.querySelector<HTMLElement>('.screen')!

  return {
    ...page,
    spot: (): string | undefined => screen.dataset['spot'],
    speech: (): string => page.text('[aria-live]'),
  }
}

test('Should go from one thing to the next, and back to the start', () => {
  const { host, spot, press, speech } = visit()
  const spots = Array.from({ length: 5 }, () => {
    press('Next')

    return spot()
  })

  expect(spots).toEqual(['sales', 'week', 'order', 'owner', undefined])
  expect(
    ['sales', 'week', 'order', 'owner'].map((name) => {
      return host.querySelectorAll(`.${name}`).length
    }),
  ).toEqual([1, 1, 1, 1])

  const goodbye = speech()

  press('Start again')
  expect(spot()).toBeUndefined()
  expect(speech()).not.toBe(goodbye)
})

test('Should go back without losing the focus at the first stop', () => {
  const { button, spot, press } = visit()

  press('Next')
  press('Next')
  act(() => button('Back').focus())
  press('Back')
  expect(spot()).toBe('sales')
  expect(document.activeElement).toBe(button('Back'))

  press('Back')
  expect(spot()).toBeUndefined()
  expect(document.activeElement).toBe(button('Next'))
})

test('Should explain a chosen part of the dashboard and carry on from there', () => {
  const { button, spot, press, speech } = visit()

  press('Weekly sales')
  expect(spot()).toBe('week')
  expect(button('Weekly sales').getAttribute('aria-pressed')).toBe('true')
  expect(speech()).toContain('Monday')
  press('Next')
  expect(spot()).toBe('order')
  expect(button('Weekly sales').getAttribute('aria-pressed')).toBe('false')
  press('Your profile')
  expect(spot()).toBe('owner')
  press('Sales today€1,284')
  expect(spot()).toBe('sales')
  press('New order')
  expect(spot()).toBe('order')
})

test('Should look at what it talks about, and be looked back at', () => {
  const { host, gaze, press, wait } = visit(true)

  for (const [index, name] of ['sales', 'week', 'order', 'owner'].entries()) {
    place(host.querySelector(`.${name}`)!, index % 2 ? 'right' : 'left')
  }

  place(host.querySelector('.guide > div')!, 'left')
  press('Next')
  wait(2.5)
  const [guide, owner] = [gaze('.guide'), gaze('.owner')]

  press('Next')
  press('Next')
  press('Next')
  wait(2.5)
  const goodbye = gaze('.guide')

  expect(goodbye).toBeGreaterThan(guide + 16)
  expect(gaze('.owner')).toBeLessThan(owner - 8)

  press('Next')
  wait(2.5)
  expect(gaze('.guide')).toBeLessThan(goodbye - 8)
})
