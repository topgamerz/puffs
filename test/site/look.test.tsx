import { act } from 'react'
import type { Root } from 'react-dom/client'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Moving } from '../../site/src/parts/bot.tsx'
import { Look } from '../../site/src/sections/look.tsx'
import { fakeScreen, frames } from '../helpers.ts'

let host: HTMLElement
let root: Root
let changeSize: () => void
let court: DOMRect
let see: (ratio: number) => void

const ball = (): HTMLButtonElement => host.querySelector('.tennis-ball')!

const line = (index: number): HTMLButtonElement => {
  return host.querySelectorAll<HTMLButtonElement>('.orders button')[index]!
}

const pressed = (): (string | null)[] => {
  return [0, 1, 2].map((index) => line(index).getAttribute('aria-pressed'))
}

const placeOf = (): [x: number, y: number] => {
  const [x, y] = line(0).textContent.match(/-?\d+/g)!.map(Number)

  return [x!, y!]
}

const press = (key: string): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
  })

  act(() => ball().dispatchEvent(event))

  return event
}

const send = (type: string, x: number, y: number, time: number): void => {
  const event = new PointerEvent(type, {
    bubbles: true,
    isPrimary: true,
    pointerId: 1,
    pointerType: 'mouse',
    clientX: x,
    clientY: y,
  })

  Object.defineProperty(event, 'timeStamp', { value: time })
  act(() => ball().dispatchEvent(event))
}

const hover = (type: string, pointerType: string): void => {
  const event = new PointerEvent(type, { bubbles: true, pointerType })

  act(() => ball().dispatchEvent(event))
}

/** How far it goes in some frames, once it has its pace. */
const stretch = (): number => {
  act(() => frames(20))

  const [from] = placeOf()

  act(() => frames(20))

  return Math.abs(placeOf()[0] - from)
}

/** Takes the ball up and a bit to the left, and says how far it goes alone. */
const throwAt = (first: number, second: number, end: number): number => {
  render(true)
  act(() => see(1))
  send('pointerdown', 500, 400, 0)
  send('pointermove', 490, 250, first)
  send('pointermove', 480, 100, second)
  act(() => frames(10))

  const [from] = placeOf()

  send('lostpointercapture', 480, 100, end)
  act(() => frames(10))

  return placeOf()[0] - from
}

const click = (detail: number): void => {
  const event = new MouseEvent('click', { bubbles: true, detail })

  act(() => ball().dispatchEvent(event))
}

const render = (moving: boolean): void => {
  act(() =>
    root.render(
      <Moving value={moving}>
        <Look />
      </Moving>,
    ),
  )
}

beforeEach(() => {
  fakeScreen()
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      private readonly callback: (entries: unknown[]) => void

      constructor(callback: (entries: unknown[]) => void) {
        this.callback = callback
      }

      observe = (target: Element): void => {
        if (target.id !== 'look') return

        see = (intersectionRatio) => this.callback([{ intersectionRatio }])
      }

      unobserve = vi.fn<() => void>()
      disconnect = vi.fn<() => void>()
    },
  )
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        changeSize = callback
      }

      observe = vi.fn<() => void>()
      disconnect = vi.fn<() => void>()
    },
  )
  court = new DOMRect(0, 300, 1000, 400)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => court,
  )
  HTMLElement.prototype.setPointerCapture = vi.fn<(id: number) => void>()
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

test('Should have a crowd of every shape and only one bot asleep', () => {
  render(true)

  expect(host.querySelectorAll('.tier svg').length).toBeGreaterThan(20)
  expect(host.querySelectorAll('.tier .sleeping')).toHaveLength(1)
  expect(host.querySelector('.crowd')!.getAttribute('aria-hidden')).toBe('true')
})

test('Should press one line at a time', () => {
  render(true)

  expect(pressed()).toEqual(['true', 'false', 'false'])

  act(() => line(1).click())

  expect(pressed()).toEqual(['false', 'true', 'false'])

  act(() => line(2).click())

  expect(pressed()).toEqual(['false', 'false', 'true'])

  act(() => line(0).click())

  expect(pressed()).toEqual(['true', 'false', 'false'])
})

test('Should say where the ball is, with a name that does not change', () => {
  render(false)

  expect(line(0).textContent).toMatch(
    /^botijo\.lookAt\(\{ x: \d+, y: \d+ \}\)$/,
  )
  expect(line(0).getAttribute('aria-label')).toBe('botijo.lookAt({ x, y })')
})

test('Should move the ball with the arrow keys, also when still', () => {
  render(false)

  const before = line(0).textContent
  const event = press('ArrowLeft')
  const after = line(0).textContent

  expect(event.defaultPrevented).toBe(true)
  expect(after).not.toBe(before)
  expect(press('Tab').defaultPrevented).toBe(false)
  expect(line(0).textContent).toBe(after)
})

test('Should look at the ball again when somebody takes it', () => {
  render(false)
  act(() => line(2).click())
  press('ArrowUp')

  expect(pressed()).toEqual(['true', 'false', 'false'])
})

test('Should carry the ball with the pointer and leave it there', () => {
  render(false)

  const [x, y] = placeOf()

  send('pointerdown', 500, 400, 0)
  send('pointermove', 400, 350, 16)
  send('pointermove', 300, 330, 32)
  send('lostpointercapture', 300, 330, 40)

  expect(line(0).textContent).toBe(
    `botijo.lookAt({ x: ${x - 200}, y: ${y - 70} })`,
  )
})

test('Should not take a drag for a press', () => {
  render(false)
  send('pointerdown', 500, 400, 0)
  send('pointermove', 300, 330, 16)
  send('lostpointercapture', 300, 330, 20)

  const dropped = line(0).textContent

  click(1)

  expect(line(0).textContent).toBe(dropped)

  click(0)

  expect(line(0).textContent).not.toBe(dropped)
})

test('Should take the tap of a trembling hand for a press', () => {
  render(false)

  const before = line(0).textContent

  send('pointerdown', 500, 400, 0)
  send('pointermove', 502, 401, 16)
  send('lostpointercapture', 502, 401, 20)

  expect(line(0).textContent).toBe(before)

  click(1)

  expect(line(0).textContent).not.toBe(before)
})

test('Should throw the ball at the speed of the hand', () => {
  const thrown = throwAt(16, 32, 40)

  expect(thrown).toBeLessThan(-40)
  expect(thrown).toBeGreaterThan(-120)
})

test('Should not throw the ball away when two moves come at once', () => {
  const thrown = throwAt(16, 16, 40)

  expect(thrown).toBeLessThan(0)
  expect(thrown).toBeGreaterThan(-120)
})

test('Should drop the ball when the hand had stopped', () => {
  expect(throwAt(16, 32, 400)).toBe(0)
})

test('Should only listen to the main button of one pointer', () => {
  render(false)

  const before = line(0).textContent
  const right = new PointerEvent('pointerdown', {
    bubbles: true,
    isPrimary: true,
    button: 2,
  })

  act(() => ball().dispatchEvent(right))
  send('pointermove', 300, 330, 16)
  send('lostpointercapture', 300, 330, 20)

  expect(line(0).textContent).toBe(before)
})

test('Should tell again where the ball is when the page moves', () => {
  render(false)
  act(() => see(1))

  const before = line(0).textContent

  court = new DOMRect(0, 100, 1000, 400)
  act(() => window.dispatchEvent(new Event('scroll')))

  const scrolled = line(0).textContent

  court = new DOMRect(0, 100, 500, 400)
  act(() => changeSize())

  expect(scrolled).not.toBe(before)
  expect(line(0).textContent).not.toBe(scrolled)
})

test('Should skip scroll updates outside the viewport and catch up on entry', () => {
  render(false)
  const before = line(0).textContent
  court = new DOMRect(0, 100, 1000, 400)
  act(() => window.dispatchEvent(new Event('scroll')))
  expect(line(0).textContent).toBe(before)
  act(() => see(1))
  expect(line(0).textContent).not.toBe(before)
})

test('Should only play while somebody sees it', () => {
  render(true)
  act(() => frames(30))

  const before = placeOf()

  act(() => see(1))
  act(() => frames(30))

  const during = placeOf()

  act(() => see(0))
  act(() => frames(30))

  expect(during).not.toEqual(before)
  expect(placeOf()).toEqual(during)
})

test('Should fall when the keyboard leaves it in the air', () => {
  render(true)
  act(() => see(1))
  act(() => ball().focus())
  press('ArrowUp')
  press('ArrowUp')
  act(() => frames(30))

  const [, waiting] = placeOf()

  act(() => frames(30))

  expect(placeOf()[1]).toBe(waiting)

  act(() => ball().blur())
  act(() => frames(12))

  expect(placeOf()[1]).toBeGreaterThan(waiting)
})

test('Should keep flying when the keyboard leaves it', () => {
  render(true)
  act(() => see(1))
  act(() => ball().focus())
  act(() => ball().click())
  act(() => frames(20))

  const [before] = placeOf()

  act(() => ball().blur())
  act(() => frames(20))

  expect(Math.abs(placeOf()[0] - before)).toBeGreaterThan(50)
})

test('Should slow down under the mouse, not under a finger', () => {
  render(true)
  act(() => see(1))
  act(() => frames(5))
  hover('pointerover', 'mouse')

  const slow = stretch()

  hover('pointerout', 'mouse')
  hover('pointerover', 'touch')

  expect(stretch()).toBeGreaterThan(slow * 2)
})

test('Should have as much room for a number as it has digits', () => {
  render(false)

  const [x, y] = placeOf()
  const numbers = [...line(0).querySelectorAll('b')]
  const rooms = (): string[] => {
    return numbers.map(({ style }) => style.getPropertyValue('--digits'))
  }

  send('pointerdown', 500, 400, 0)
  send('pointermove', 500 + 1234 - x, 400 + 56 - y, 16)

  expect(placeOf()).toEqual([1234, 56])
  expect(rooms()).toEqual(['4', '2'])

  send('pointermove', 500 + 789 - x, 400 + 56 - y, 32)

  expect(rooms()).toEqual(['3', '2'])
})
