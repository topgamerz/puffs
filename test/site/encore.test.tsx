import type { BotijoElement, GestureSpec } from 'botijo'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { listenForEncore } from '../../site/src/encore.ts'
import { Moving } from '../../site/src/parts/bot.tsx'
import { CurtainCall } from '../../site/src/parts/curtain-call.tsx'
import { fakeScreen, frames } from '../helpers.ts'

const wheel = (deltaY: number): void => {
  window.dispatchEvent(new WheelEvent('wheel', { deltaY }))
}

const key = (target: EventTarget, value: string): void => {
  const event = new KeyboardEvent('keydown', { key: value, bubbles: true })
  act(() => target.dispatchEvent(event))
}

const touch = (type: string, x: number, y: number, fingers = 1): void => {
  const event = new Event(type)
  Object.defineProperty(event, 'touches', {
    value: Array.from({ length: fingers }, () => ({ clientX: x, clientY: y })),
  })
  window.dispatchEvent(event)
}

const troupe = () => {
  const row = document.createElement('div')
  const jumps: number[] = []
  const flips: number[] = []
  for (let i = 0; i < 6; i++) {
    const button = document.createElement('button')
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    Object.assign(svg, {
      play: (gesture: GestureSpec) => {
        if (gesture.kick?.y) jumps.push(i)
        if (gesture.flips) flips.push(i)
      },
    })
    button.append(svg)
    row.append(button)
    Object.defineProperty(button, 'offsetWidth', { value: i ? 80 : 0 })
  }
  const stop = listenForEncore(row)

  return { row, jumps, flips, stop }
}

let host: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.useFakeTimers()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.useRealTimers()
})

test('Should wave in both directions and then tumble out from the middle', () => {
  const { jumps, flips, stop } = troupe()

  wheel(120)
  wheel(240)
  vi.advanceTimersByTime(2200)
  expect(jumps.splice(0)).toEqual([1, 2, 3, 4, 5])
  expect(flips.splice(0)).toEqual([3])

  key(document.body, 'PageDown')
  vi.advanceTimersByTime(2200)
  expect(jumps.splice(0)).toEqual([5, 4, 3, 2, 1])
  flips.length = 0

  touch('touchstart', 90, 100)
  touch('touchmove', 96, 54)
  vi.advanceTimersByTime(2200)
  expect(jumps).toEqual([3, 2, 4, 1, 5])
  expect(flips).toEqual(jumps)
  stop()
})

test('Should ignore regular scrolling, sideways swipes and a drag and stop mid-wave', () => {
  const { row, jumps, stop } = troupe()

  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(
    window.innerHeight + 80,
  )
  wheel(120)
  vi.stubGlobal('scrollY', 80)
  wheel(-120)
  touch('touchstart', 100, 80, 2)
  touch('touchmove', 200, 20)
  touch('touchstart', 0, 100)
  touch('touchmove', 200, 64)
  window.dispatchEvent(
    new KeyboardEvent('keydown', { key: ' ', shiftKey: true }),
  )
  key(document.body, 'ArrowUp')
  key(host, ' ')
  const input = document.createElement('input')
  host.append(input)
  key(input, 'ArrowDown')
  const held = row.querySelector('button')!
  held.dataset.held = ''
  wheel(120)
  delete held.dataset.held
  vi.advanceTimersByTime(2500)
  expect(jumps).toHaveLength(0)

  key(document.body, 'End')
  vi.advanceTimersByTime(160)
  expect(jumps).toEqual([1])
  held.dataset.held = ''
  vi.advanceTimersByTime(120)
  delete held.dataset.held
  stop()
  vi.advanceTimersByTime(3000)
  wheel(500)
  vi.advanceTimersByTime(3000)
  expect(jumps).toEqual([1])
})

const order = (): HTMLButtonElement[] => [
  ...host.querySelectorAll<HTMLButtonElement>('.peek button'),
]

const lineup = (moving: boolean) => {
  fakeScreen()
  vi.stubGlobal('IntersectionObserver', undefined)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(80)
  act(() =>
    root.render(
      <Moving value={moving}>
        <CurtainCall />
      </Moving>,
    ),
  )
  act(() => frames(1))

  const first = order()[0]!
  const bot = first.querySelector<BotijoElement>('svg')!
  const jump = vi.spyOn(bot, 'play')
  first.setPointerCapture = vi.fn<(id: number) => void>()
  first.getBoundingClientRect = () => new DOMRect(0, 0, 80, 80)
  const pointer = (type: string, x: number): void => {
    const event = new PointerEvent(type, {
      bubbles: true,
      isPrimary: true,
      pointerId: 1,
      clientX: x,
      detail: 1,
    })
    act(() => first.dispatchEvent(event))
  }

  return { first, pointer, jump }
}

test('Should swap only the dragged pair and let a tap jump afterwards', () => {
  const { first, pointer, jump } = lineup(true)
  const before = order()

  pointer('pointerdown', 0)
  pointer('pointermove', 80)
  pointer('pointermove', 240)
  pointer('pointerup', 240)
  pointer('click', 240)
  expect(order()).toEqual([
    before[3],
    before[1],
    before[2],
    first,
    ...before.slice(4),
  ])
  expect(jump).not.toHaveBeenCalled()

  pointer('pointerdown', 0)
  pointer('pointermove', 1)
  pointer('pointerup', 1)
  pointer('click', 1)
  expect(jump).toHaveBeenCalledOnce()
})

test('Should let the bot return to its spot without swapping or picking up a second one', () => {
  const { first, pointer } = lineup(true)
  const before = order()

  pointer('pointermove', 80)
  pointer('pointerup', 80)
  pointer('pointerdown', 0)
  pointer('pointermove', 120)
  pointer('pointerdown', 120)
  key(first, 'ArrowRight')
  pointer('pointermove', 0)
  pointer('pointerup', 0)
  expect(order()).toEqual(before)
  expect(first.style.transform).toBe('')
})

test('Should glide from the old seat to the new one and stop when a bot is caught', () => {
  const { first, pointer } = lineup(true)
  const cancel = vi.fn<() => void>()
  const animate = vi.fn<(frames: Keyframe[]) => void>()
  Object.assign(first, { animate, getAnimations: () => [{ cancel }] })
  first.getBoundingClientRect = () =>
    new DOMRect(order().indexOf(first) * 80, 0, 80, 80)

  key(first, 'ArrowRight')
  expect(animate.mock.lastCall![0][0]!.transform).toContain('-80px')
  cancel.mockClear()
  pointer('pointerdown', 80)
  pointer('pointermove', 92)
  expect(cancel).toHaveBeenCalledOnce()
  pointer('lostpointercapture', 92)
  expect(order()[1]).toBe(first)
  expect(first.style.transform).toBe('')
})

test('Should cancel a drag and keep keyboard focus on a bot while it changes seats, even when paused', () => {
  const { first, pointer, jump } = lineup(false)
  const before = order()

  pointer('pointerdown', 0)
  pointer('pointermove', 500)
  pointer('pointercancel', 500)
  expect(order()).toEqual(before)
  expect(first.style.transform).toBe('')

  first.focus()
  key(first, 'ArrowLeft')
  expect(order()).toEqual(before)
  key(first, 'ArrowRight')
  expect(order()[1]).toBe(first)
  expect(document.activeElement).toBe(first)
  expect(host.querySelector('[role=status]')!.textContent).toContain(
    first.getAttribute('aria-label'),
  )
  key(first, 'ArrowLeft')
  expect(order()).toEqual(before)
  act(() => first.click())
  expect(jump).not.toHaveBeenCalled()
})
