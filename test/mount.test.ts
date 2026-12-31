import { afterEach, expect, test, vi } from 'vitest'
import { mountBotijo } from '../src/index.ts'
import { fakeScreen, frames, numbersOf } from './helpers.ts'

afterEach(() => {
  document.body.replaceChildren()
  vi.useRealTimers()
})

test('Should add a bot at the end of an element', () => {
  const host = document.createElement('div')

  host.append('Ada')

  const { element, destroy } = mountBotijo(host, { name: 'ada', size: 80 })

  expect(host.lastChild).toBe(element)
  expect(host.firstChild!.textContent).toBe('Ada')
  expect(element.getAttribute('width')).toBe('80')
  expect(element.querySelector('[data-b=skin]')).not.toBeNull()

  destroy()
})

test('Should find its host with a selector', () => {
  document.body.innerHTML = '<div id="bot"></div>'

  const { element, destroy } = mountBotijo('#bot')

  expect(element.parentElement!.id).toBe('bot')

  destroy()
})

test('Should say so when nothing matches the selector', () => {
  expect(() => mountBotijo('#nowhere')).toThrow(
    '[botijo] Nothing matches "#nowhere".',
  )
})

test('Should merge updates into the options it already has', () => {
  const { element, update, destroy } = mountBotijo(document.body, {
    label: 'Ada',
    size: 80,
  })

  update({ size: 120 })

  expect(element.getAttribute('width')).toBe('120')
  expect(element.getAttribute('aria-label')).toBe('Ada')

  update({ label: undefined })

  expect(element.hasAttribute('aria-label')).toBe(false)
  expect(element.getAttribute('aria-hidden')).toBe('true')

  destroy()
})

test('Should perform gestures', () => {
  const screen = fakeScreen()
  const { element, play, destroy } = mountBotijo(document.body, {
    name: 'ada',
    animate: 'hover',
  })

  screen.show(true)

  const before = element.innerHTML

  play('nod')
  frames(20)

  expect(element.innerHTML).not.toBe(before)

  destroy()
})

test('Should look where it is told', () => {
  const screen = fakeScreen()
  const { element, lookAt, destroy } = mountBotijo(document.body, {
    name: 'ada',
    state: {},
  })
  const eye = element.querySelector('[data-b=eyeR]')!

  screen.show(true)
  frames(60)

  const [ahead] = numbersOf(eye.getAttribute('d')!)

  lookAt({ x: 900, y: 0 })
  frames(60)

  expect(numbersOf(eye.getAttribute('d')!)[0]).toBeGreaterThan(ahead! + 4)

  destroy()
})

test('Should leave nothing behind', () => {
  const { destroy } = mountBotijo(document.body)

  destroy()

  expect(document.body.childElementCount).toBe(0)
})

test('Should move a badge with the body and update it even when motion is off', () => {
  const screen = fakeScreen()
  const { element, update, destroy } = mountBotijo(document.body, {
    shape: 'circle',
    badge: 'dot',
    label: 'One new message',
  })
  const badge = () => element.querySelector('[data-b=badge]')
  const at = () => numbersOf(badge()!.getAttribute('transform')!)

  screen.show(true)
  const start = at()
  update({ shape: 'bunny' })
  frames(16)
  expect(at()).not.toEqual(start)
  expect(element.getAttribute('aria-label')).toBe('One new message')

  screen.preferStillness(true)
  update({ badgeCorner: 'bottom-left', badgeColor: '#0af', badge: 'info' })
  expect(at()[0]).toBeLessThan(50)
  expect(at()[1]).toBeGreaterThan(50)
  expect(badge()!.querySelector('stop[stop-color="#0af"]')).not.toBeNull()
  expect(badge()!.querySelector('[stroke-linecap=round]')).not.toBeNull()
  update({ finish: 'crochet' })
  expect(badge()!.querySelector('[fill$="-yarn)"]')).not.toBeNull()
  expect(badge()!.querySelector('stop[stop-color="#0af"]')).not.toBeNull()
  update({ finish: 'line' })
  expect(badge()!.querySelector('mask')).not.toBeNull()
  expect(badge()!.querySelector('[stroke="#0af"]')).not.toBeNull()
  update({ badge: 'none' })
  expect(badge()).toBeNull()
  update({ state: { badge: 'warning' }, badge: undefined })
  expect(badge()).not.toBeNull()
  update({ state: 'idle' })
  expect(badge()).toBeNull()

  destroy()
})
