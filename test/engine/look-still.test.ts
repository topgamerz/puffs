import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Animation, BotijoElement } from '../../src/engine/animate.ts'
import { animateBotijo } from '../../src/engine/animate.ts'
import type { BotijoOptions, Spot } from '../../src/options.ts'
import { renderBotijo } from '../../src/render-string.ts'
import type { FakeScreen } from '../helpers.ts'
import { boxOf, createSvg, fakeScreen, frames, spotsOf } from '../helpers.ts'

interface Scene {
  readonly svg: BotijoElement
  readonly animation: Animation
}

const LEFT: Spot = { x: -900, y: 0 }
const RIGHT: Spot = { x: 900, y: 0 }
const STILL = [
  ['does not animate', { animate: false }, false],
  ['only moves under the pointer', { animate: 'hover' }, false],
  ['honours reduced motion', { animate: true }, true],
] as const

const running: Animation[] = []

let screen: FakeScreen

const mount = (options: BotijoOptions): Scene => {
  const svg = createSvg() as BotijoElement
  const animation = animateBotijo(svg, { eyes: 'dot', ...options })

  running.push(animation)

  return { svg, animation }
}

const eyeX = (svg: Element): number => {
  const eye = svg.querySelector('[data-b=eyeR]')!

  return boxOf(spotsOf(eye.getAttribute('d')!)).x
}

const pathsOf = (markup: string): string[] => {
  return [...markup.matchAll(/ d="([^"]+)"/g)].map(([, path]) => path!)
}

const pointAt = (type: string, clientX = 0): MouseEvent => {
  return new MouseEvent(type, { clientX })
}

beforeEach(() => {
  screen = fakeScreen()
})

afterEach(() => {
  for (const animation of running.splice(0)) animation.stop()

  document.body.replaceChildren()
  vi.useRealTimers()
})

test.each(STILL)(
  'Should look at once, and never move, when it %s',
  (_, { animate }, still) => {
    screen.preferStillness(still)

    const options = { name: 'ada', eyes: 'dot', animate } as const
    const { svg, animation } = mount({ ...options, lookAt: RIGHT })
    const right = eyeX(svg)

    screen.show(true)

    expect(eyeX(svg)).toBe(right)

    svg.lookAt(LEFT)

    const left = eyeX(svg)

    expect(left).toBeLessThan(right - 8)

    svg.lookAt(null)

    expect(eyeX(svg)).toBe(right)

    animation.update({ ...options, lookAt: LEFT })

    expect(eyeX(svg)).toBe(left)

    frames(30)

    expect(eyeX(svg)).toBe(left)

    animation.update(options)

    expect(eyeX(svg)).toBeGreaterThan(left + 2)
    expect(eyeX(svg)).toBeLessThan(right - 2)
  },
)

test('Should already look somewhere when it stops moving', () => {
  const { svg } = mount({ lookAt: LEFT })

  screen.show(true)
  frames(60)

  const left = eyeX(svg)

  svg.lookAt(RIGHT)
  screen.preferStillness(true)

  expect(eyeX(svg)).toBeGreaterThan(left + 8)
})

test('Should look where its target is each time it is told', () => {
  const target = { x: -900, y: 0 }
  const { svg } = mount({ animate: false })

  screen.show(true)
  svg.lookAt(target)

  const left = eyeX(svg)

  target.x = 900
  frames(10)

  expect(eyeX(svg)).toBe(left)

  svg.lookAt(target)

  expect(eyeX(svg)).toBeGreaterThan(left + 8)
})

test('Should not look at the pointer while it is still', () => {
  const { svg, animation } = mount({ animate: false, follow: true })

  screen.show(true)

  const ahead = eyeX(svg)

  dispatchEvent(pointAt('pointermove', 900))
  svg.lookAt(null)
  animation.update({ eyes: 'dot', animate: false, follow: true, label: 'Ada' })

  expect(eyeX(svg)).toBe(ahead)
})

test('Should wait to be on screen to be drawn again', () => {
  const { svg } = mount({ animate: false })

  screen.show(true)
  screen.show(false)

  const before = eyeX(svg)

  svg.lookAt(RIGHT)

  expect(eyeX(svg)).toBe(before)

  screen.show(true)

  expect(eyeX(svg)).toBeGreaterThan(before + 4)
})

test('Should turn smoothly if it is told while it settles', () => {
  const { svg } = mount({ animate: 'hover', lookAt: LEFT })

  screen.show(true)
  svg.dispatchEvent(pointAt('pointerenter'))
  frames(60)
  svg.dispatchEvent(pointAt('pointerleave'))
  frames(1)

  const left = eyeX(svg)

  svg.lookAt(RIGHT)

  expect(eyeX(svg)).toBe(left)

  frames(120)

  expect(eyeX(svg)).toBeGreaterThan(left + 8)
})

test('Should turn from the still drawing when it can move', () => {
  const { svg } = mount({ name: 'ada', lookAt: RIGHT })
  const ahead = eyeX(svg)

  screen.show(true)

  expect(eyeX(svg)).toBe(ahead)
  expect(pathsOf(svg.innerHTML)).toEqual(
    expect.arrayContaining(pathsOf(renderBotijo({ name: 'ada', eyes: 'dot' }))),
  )

  frames(60)

  expect(eyeX(svg)).toBeGreaterThan(ahead + 4)
})

test.each(['idle', 'listening', 'sleeping'] as const)(
  'Should be the same drawing as an image that is %s',
  (state) => {
    const options = { name: 'ada', eyes: 'dot', state, size: 120 } as const
    const svg = createSvg() as BotijoElement

    svg.getBoundingClientRect = () => new DOMRect(300, 200, 120, 120)

    running.push(
      animateBotijo(svg, {
        ...options,
        animate: false,
        lookAt: { x: 500, y: 190 },
      }),
    )

    expect(pathsOf(svg.innerHTML)).toEqual(
      expect.arrayContaining(
        pathsOf(renderBotijo({ ...options, lookAt: { x: 200, y: -10 } })),
      ),
    )
  },
)

test('Should be the same drawing whatever it was before', () => {
  const before = { name: 'ada', state: 'thinking', shape: 'star' } as const
  const after = {
    name: 'bob',
    state: 'love',
    finish: 'glass',
    shadow: true,
    lookAt: RIGHT,
  } as const
  const { svg, animation } = mount({ ...before, animate: false })
  const fresh = mount({ ...after, animate: false })

  animation.update({ ...after, eyes: 'dot', animate: false })

  expect(pathsOf(svg.innerHTML)).toEqual(pathsOf(fresh.svg.innerHTML))
})

test('Should never rest with its eyes shut', () => {
  const { svg } = mount({ animate: 'hover', state: {} })
  const heightOf = (): number => {
    const eye = svg.querySelector('[data-b=eyeR]')!

    return boxOf(spotsOf(eye.getAttribute('d')!)).height
  }
  const open = heightOf()

  screen.show(true)
  svg.dispatchEvent(pointAt('pointerenter'))

  for (let frame = 0; heightOf() > open / 2 && frame < 600; frame++) frames(1)

  expect(heightOf()).toBeLessThan(open / 2)

  svg.dispatchEvent(pointAt('pointerleave'))
  frames(120)

  expect(heightOf()).toBeCloseTo(open, 0)
})
