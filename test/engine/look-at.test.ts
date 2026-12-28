import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import type { Animation, BotijoElement } from '../../src/engine/animate.ts'
import { animateBotijo } from '../../src/engine/animate.ts'
import type { BotijoOptions, Spot } from '../../src/options.ts'
import type { FakeScreen } from '../helpers.ts'
import { boxOf, createSvg, fakeScreen, frames, spotsOf } from '../helpers.ts'

interface Scene {
  readonly svg: BotijoElement
  readonly animation: Animation
}

const SVG = 'http://www.w3.org/2000/svg'
const LEFT: Spot = { x: -900, y: 0 }
const RIGHT: Spot = { x: 900, y: 0 }

const running: Animation[] = []

let screen: FakeScreen

const bring = (options: BotijoOptions = {}): Scene => {
  const svg = createSvg() as BotijoElement
  const animation = animateBotijo(svg, { eyes: 'dot', state: {}, ...options })

  running.push(animation)
  screen.show(true)
  frames(60)

  return { svg, animation }
}

const eyeOf = (svg: Element) => {
  const eye = svg.querySelector('[data-b=eyeR]')!

  return boxOf(spotsOf(eye.getAttribute('d')!))
}

const eyeX = (svg: Element): number => eyeOf(svg).x

const placed = <E extends Element>(element: E, { x, y }: Spot): E => {
  element.getBoundingClientRect = () => new DOMRect(x - 10, y - 10, 20, 20)

  return element
}

const elementAt = (spot: Spot): Element => {
  return placed(document.createElement('div'), spot)
}

const frameAt = (left: number, top: number): Document => {
  const frame = document.createElement('iframe')

  document.body.append(frame)
  frame.getBoundingClientRect = () => new DOMRect(left, top, 300, 200)

  return frame.contentDocument!
}

/** Lowest the eyelids get, as a part of the height of the open eye. */
const narrowest = (svg: Element, count: number): number => {
  const open = eyeOf(svg).height
  const heights = Array.from({ length: count }, () => {
    frames(1)

    return eyeOf(svg).height
  })

  return Math.min(...heights) / open
}

beforeEach(() => {
  screen = fakeScreen()
})

afterEach(() => {
  for (const animation of running.splice(0)) animation.stop()

  document.body.replaceChildren()
  vi.useRealTimers()
})

test('Should look at a point of the window', () => {
  const right = bring({ lookAt: RIGHT })
  const left = bring({ lookAt: LEFT })

  expect(eyeX(right.svg)).toBeGreaterThan(eyeX(left.svg) + 8)
})

test('Should look at the middle of an element', () => {
  const { svg } = bring({ lookAt: elementAt(RIGHT) })
  const point = bring({ lookAt: RIGHT })

  expect(Math.abs(eyeX(svg) - eyeX(point.svg))).toBeLessThan(2)
})

test('Should ask a function where to look on every frame', () => {
  let target: Spot | null = null

  const { svg } = bring({ lookAt: () => target })
  const ahead = eyeX(svg)

  target = RIGHT
  frames(60)

  expect(eyeX(svg)).toBeGreaterThan(ahead + 4)

  target = null
  frames(120)

  expect(eyeX(svg)).toBeCloseTo(ahead, 0)
})

test('Should obey when it is told where to look, until it is let go', () => {
  const { svg } = bring({ lookAt: LEFT })
  const left = eyeX(svg)

  svg.lookAt(RIGHT)
  frames(60)

  expect(eyeX(svg)).toBeGreaterThan(left + 8)

  svg.lookAt(null)
  frames(120)

  expect(eyeX(svg)).toBeCloseTo(left, 0)
})

test.each([
  ['an SVG element', () => document.createElementNS(SVG, 'rect')],
  ['an element of an iframe', () => frameAt(0, 0).createElement('div')],
  ['a range of text', () => document.createRange() as unknown as Element],
])('Should look at %s', (_, create) => {
  const { svg } = bring({ lookAt: placed(create(), RIGHT) })
  const point = bring({ lookAt: RIGHT })

  expect(eyeX(svg)).toBeCloseTo(eyeX(point.svg), 0)
})

test('Should find an element of an iframe where the iframe is', () => {
  const button = frameAt(800, -10).createElement('button')
  const { svg } = bring({ lookAt: placed(button, { x: 100, y: 10 }) })
  const point = bring({ lookAt: RIGHT })

  expect(eyeX(svg)).toBeCloseTo(eyeX(point.svg), 0)
})

test('Should look out of the iframe it is in', () => {
  const inside = frameAt(1800, 0)
  const { svg } = bring({ lookAt: elementAt(RIGHT) })
  const right = eyeX(svg)

  inside.body.append(svg)
  frames(60)

  expect(eyeX(svg)).toBeLessThan(right - 8)
})

test.each<[string, BotijoOptions['lookAt']]>([
  ['a point without numbers', { x: Number.NaN, y: Number.NaN }],
  ['a point at infinity', { x: Infinity, y: 0 }],
  ['an element out of the document', document.createElement('div')],
  ['a function that returns nothing', () => undefined],
  ['a selector', '#nowhere' as unknown as Spot],
])('Should count %s as no target at all', (_, lookAt) => {
  const { svg } = bring({ lookAt })
  const free = bring()

  expect(svg.innerHTML).not.toContain('NaN')
  expect(eyeX(svg)).toBeCloseTo(eyeX(free.svg), 0)
})

test('Should go back to its options when its target is gone', () => {
  const { svg } = bring({ lookAt: LEFT })
  const left = eyeX(svg)
  const element = elementAt(RIGHT)

  svg.lookAt(element)
  frames(60)

  expect(eyeX(svg)).toBeGreaterThan(left + 8)

  element.getBoundingClientRect = () => new DOMRect()
  frames(120)

  expect(eyeX(svg)).toBeCloseTo(left, 0)
})

test('Should look straight at a faraway target, not at a corner', () => {
  const level = bring({ lookAt: { x: 1200, y: 0 } })
  const lower = bring({ lookAt: { x: 1200, y: 150 } })

  expect(eyeOf(lower.svg).y - eyeOf(level.svg).y).toBeGreaterThan(1)
  expect(eyeOf(lower.svg).y - eyeOf(level.svg).y).toBeLessThan(5)
})

test.each(CATALOG.state)('Should obey while it is %s', (state) => {
  const right = bring({ state, lookAt: RIGHT })
  const left = bring({ state, lookAt: LEFT })

  expect(eyeX(right.svg)).toBeGreaterThan(eyeX(left.svg) + 6)
})

test('Should look where it is told rather than at the pointer', () => {
  const { svg } = bring({ follow: true, lookAt: LEFT })
  const free = bring({ follow: true })

  dispatchEvent(new MouseEvent('pointermove', { clientX: 900, clientY: 0 }))
  frames(60)

  expect(eyeX(free.svg)).toBeGreaterThan(eyeX(svg) + 8)
})

test('Should keep some life of its own while it stares', () => {
  const { svg } = bring({ state: 'idle', name: 'ada', lookAt: RIGHT })
  const seen = Array.from({ length: 20 }, () => {
    frames(30)

    return eyeX(svg)
  })

  expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(0.3)
  expect(Math.max(...seen) - Math.min(...seen)).toBeLessThan(6)
})

test('Should move its eyes first and its body after them', () => {
  const { svg } = bring({ lookAt: LEFT })
  const placeOf = (key: 'eyeR' | 'skin'): number => {
    const path = svg.querySelector(`[data-b=${key}]`)!

    return boxOf(spotsOf(path.getAttribute('d')!)).left
  }
  const start = { eye: placeOf('eyeR'), body: placeOf('skin') }

  svg.lookAt(RIGHT)
  frames(6)

  const soon = { eye: placeOf('eyeR'), body: placeOf('skin') }

  frames(60)

  const end = { eye: placeOf('eyeR'), body: placeOf('skin') }
  const progress = (key: 'eye' | 'body'): number => {
    return (soon[key] - start[key]) / (end[key] - start[key])
  }

  expect(progress('eye')).toBeGreaterThan(0.7)
  expect(progress('body')).toBeLessThan(0.5)
})

test('Should blink on a big change of gaze, but not on a small one', () => {
  const { svg } = bring({ lookAt: LEFT })

  frames(120)
  svg.lookAt(RIGHT)

  expect(narrowest(svg, 12)).toBeLessThan(0.5)

  frames(120)
  svg.lookAt({ x: 700, y: 60 })

  expect(narrowest(svg, 12)).toBeGreaterThan(0.8)
})

test('Should not blink on the way in a state that never does', () => {
  const { svg } = bring({ state: { blinks: false }, lookAt: LEFT })

  frames(120)
  svg.lookAt(RIGHT)

  expect(narrowest(svg, 12)).toBeGreaterThan(0.8)
})

test('Should read the layout of everyone before it paints anyone', () => {
  const button = elementAt(RIGHT)
  const log: string[] = []

  for (let index = 0; index < 5; index++) {
    const { svg } = bring({ lookAt: button })
    const box = svg.getBoundingClientRect()
    const skin = svg.querySelector('[data-b=skin]')!
    const setAttribute = skin.setAttribute.bind(skin)

    svg.getBoundingClientRect = () => {
      log.push('read')

      return box
    }
    skin.setAttribute = (name, value) => {
      log.push('paint')
      setAttribute(name, value)
    }
  }

  log.length = 0
  frames(1)

  const reads = log.lastIndexOf('read') + 1

  expect(reads).toBeGreaterThanOrEqual(5)
  expect(log.indexOf('paint')).toBe(reads)
})

test('Should not read the layout when there is nothing to look at', () => {
  const { svg } = bring()
  const read = vi.spyOn(svg, 'getBoundingClientRect')

  frames(30)

  expect(read).not.toHaveBeenCalled()
})
