import { afterEach, expect, test, vi } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { COLORS } from '../../src/core/colors.ts'
import { defineShape } from '../../src/core/define-shape.ts'
import type { Animation, BotijoElement } from '../../src/engine/animate.ts'
import { animateBotijo } from '../../src/engine/animate.ts'
import { takeTurns } from '../../src/engine/stage.ts'
import { defineGesture } from '../../src/motion/define.ts'
import type { Gesture } from '../../src/motion/gestures.ts'
import { GESTURES } from '../../src/motion/gestures.ts'
import type { Pose } from '../../src/motion/pose.ts'
import type { BotijoOptions } from '../../src/options.ts'
import { renderBotijo } from '../../src/render-string.ts'
import { stillMarkup } from '../../src/still.ts'
import type { FakeScreen, Spot } from '../helpers.ts'
import {
  boxOf,
  createSvg,
  fakeScreen,
  frames,
  numbersOf,
  spotsOf,
} from '../helpers.ts'

interface Scene {
  readonly svg: BotijoElement
  readonly animation: Animation
  readonly screen: FakeScreen
}

const STATES = ['success', 'surprised'] as const

/** How hard a cheer takes off, in units per frame. Nothing pushes harder. */
const TAKE_OFF = 6

/** A bot that pops comes out of nothing. The others never lose their body. */
const SMALLEST: Partial<Record<Gesture, number>> = { pop: 0 }

const WRONG_GESTURES = [
  {},
  null,
  7,
  { seconds: 0 },
  { seconds: Number.NaN },
  { seconds: Infinity },
  { seconds: 1, track: { x: [], puff: [Number.NaN, 1] } },
  { seconds: 1, track: { tilt: null, nose: [1, 2], grow: ['big'] } },
  { seconds: 1, kick: { y: Number.NaN, squash: '1', puff: Infinity } },
  { seconds: 1, spins: Infinity, flips: 'two' },
  { seconds: 1, motion: (pose: Pose) => (pose.yaw = Number.NaN) },
]

const running: Animation[] = []

const wait = (options: BotijoOptions = {}): Scene => {
  const screen = fakeScreen()
  const svg = createSvg() as BotijoElement
  const animation = animateBotijo(svg, { name: 'ada', ...options })

  running.push(animation)

  return { svg, animation, screen }
}

const bring = (options: BotijoOptions = {}): Scene => {
  const scene = wait(options)

  scene.screen.show(true)

  return scene
}

/** How many degrees there are between two turns, by the shortest way. */
const apart = (from: number, to: number): number => {
  return Math.abs(((((to - from) % 360) + 540) % 360) - 180)
}

const attr = (svg: Element, key: string, name: string): string => {
  return svg.querySelector(`[data-b=${key}]`)!.getAttribute(name)!
}

const skinOf = (svg: Element): Spot[] => spotsOf(attr(svg, 'skin', 'd'))

const coloursOf = (markup: string): Set<string> => {
  const colours = markup.match(
    /(?:stop-color|color|fill)="(?:#[\da-f]+|currentColor)"/gi,
  )

  return new Set(colours)
}

const eyeOf = (svg: Element) => boxOf(spotsOf(attr(svg, 'eyeR', 'd')))

const heightOf = (svg: Element): number => {
  return numbersOf(attr(svg, 'bot', 'transform'))[1]!
}

const sculpted = (x: number): BotijoOptions => {
  const shape = defineShape({ parts: [[0, 0, 30, x, 0, 20]] })

  return { name: 'ada', state: {}, shape }
}

const pointAt = (type: string, clientX = 0, clientY = 0): MouseEvent => {
  return new MouseEvent(type, { clientX, clientY })
}

const movesDuring = (svg: Element, count: number): boolean => {
  const before = svg.innerHTML

  frames(count)

  return svg.innerHTML !== before
}

const longestStep = (before: Spot[], after: Spot[]): number => {
  return Math.max(
    ...before.map(([x, y], index) => {
      const [nextX, nextY] = after[index]!

      return Math.hypot(nextX - x, nextY - y)
    }),
  )
}

/** Where the body is on the canvas, hops and slides included. */
const bodyOf = (svg: Element): Spot[] => {
  const [left, top] = numbersOf(attr(svg, 'bot', 'transform'))

  return skinOf(svg).map(([x, y]) => [x + left!, y + top!])
}

/** The most that a point turns off its way in a frame once `happen` runs. */
const joltAfter = (svg: Element, happen: () => void): number => {
  const bodies = [bodyOf(svg)]

  frames(1)
  bodies.push(bodyOf(svg))
  happen()

  for (let frame = 0; frame < 60; frame++) {
    frames(1)
    bodies.push(bodyOf(svg))
  }

  const jolts = bodies.slice(2).map((body, index) => {
    const before = bodies[index]!
    const expected = bodies[index + 1]!.map(([x, y], point): Spot => {
      return [x * 2 - before[point]![0], y * 2 - before[point]![1]]
    })

    return longestStep(expected, body)
  })

  return Math.max(...jolts)
}

const jumpsDuring = (svg: Element, count: number): number => {
  let jumps = 0
  let grounded = true

  for (let frame = 0; frame < count; frame++) {
    frames(1)

    const airborne = heightOf(svg) < -5

    if (airborne && grounded) jumps++

    grounded = !airborne
  }

  return jumps
}

afterEach(() => {
  for (const animation of running.splice(0)) animation.stop()

  document.body.replaceChildren()
  vi.useRealTimers()
})

test('Should be alive once it is on screen', () => {
  const { svg } = bring()

  expect(movesDuring(svg, 30)).toBe(true)
})

test('Should keep time between turns on a slow display', () => {
  let elapsed = 0
  const { screen, svg } = wait({
    state: {
      motion: (_, { time }) => {
        elapsed = time
      },
    },
  })
  let frame: FrameRequestCallback
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frame = callback

    return 1
  })
  takeTurns([svg, createSvg()])
  screen.show(true)

  for (let tick = 1; tick <= 20; tick++) frame!(tick * 32)

  expect(elapsed).toBeGreaterThan(0.56)
  expect(elapsed).toBeLessThan(0.64)
})

test('Should rest while it is off screen', () => {
  const { svg, screen } = bring()

  screen.show(false)

  expect(movesDuring(svg, 30)).toBe(false)

  screen.show(true)

  expect(movesDuring(svg, 30)).toBe(true)
})

test('Should start exactly where the still image was', () => {
  const { svg } = bring({ state: 'thinking' })
  const before = skinOf(svg)

  frames(1)

  expect(longestStep(before, skinOf(svg))).toBeLessThan(0.6)
})

test.each(CATALOG.state)('Should never cut to or from %s', (state) => {
  const { svg, animation } = bring({ state: 'sad' })

  frames(20)

  const arrival = joltAfter(svg, () => {
    animation.update({ name: 'ada', state })
  })
  const farewell = joltAfter(svg, () => {
    animation.update({ name: 'ada', state: 'angry' })
  })

  expect(Math.max(arrival, farewell)).toBeGreaterThan(0.2)
  expect(Math.max(arrival, farewell)).toBeLessThan(TAKE_OFF)
})

test.each(CATALOG.gesture)('Should never cut %s halfway', (gesture) => {
  const { svg, animation } = bring()
  const { seconds } = GESTURES[gesture]

  for (const part of [0.25, 0.5, 0.75]) {
    const midway = Math.round(seconds * 60 * part)
    const state = part === 0.5 ? 'thinking' : 'sleeping'

    svg.play(gesture)
    frames(midway)

    expect(joltAfter(svg, () => svg.play('sigh'))).toBeLessThan(TAKE_OFF)

    frames(60)
    svg.play(gesture)
    frames(midway)

    const jolt = joltAfter(svg, () => animation.update({ name: 'ada', state }))

    expect(jolt).toBeLessThan(TAKE_OFF)
  }
})

test('Should melt from one shape and colour into others', () => {
  const { svg, animation } = bring({ shape: 'star', color: 'sky' })
  const before = skinOf(svg)

  animation.update({ name: 'ada', shape: 'cloud', color: 'cherry' })
  frames(1)

  expect(longestStep(before, skinOf(svg))).toBeLessThan(4)

  frames(6)

  expect(svg.innerHTML).not.toContain(COLORS.sky)
  expect(svg.innerHTML).not.toContain(COLORS.cherry)

  frames(200)

  expect(svg.innerHTML).toContain(COLORS.cherry)
  expect(longestStep(before, skinOf(svg))).toBeGreaterThan(8)
})

test('Should change colour halfway through another change', () => {
  const { svg, animation } = bring({ color: 'sky' })

  animation.update({ name: 'ada', color: 'cherry' })
  frames(10)
  animation.update({ name: 'ada', color: ['honey', 'rose'] })
  frames(60)

  expect(attr(svg, 'deep', 'stop-color')).toBe(COLORS.rose)
})

test('Should bring in the parts another finish needs', () => {
  const { svg, animation } = bring({ finish: 'flat' })

  frames(20)

  const before = skinOf(svg)

  expect(svg.querySelector('[data-b=streak]')).toBeNull()

  animation.update({ name: 'ada', finish: 'gloss' })

  expect(svg.querySelector('[data-b=streak]')).not.toBeNull()
  expect(longestStep(before, skinOf(svg))).toBeLessThan(0.1)
})

test.each([true, false])(
  'Should match a fresh drawing when only the finish changes (animate=%s)',
  (animate) => {
    const options = { name: 'ada', color: ['sky', 'lilac'], animate } as const
    const { svg, animation } = bring(options)

    for (const finish of ['pearl', ...CATALOG.finish] as const) {
      const next = { ...options, finish }
      const expected = coloursOf(renderBotijo(next))

      animation.update(next)
      expect(coloursOf(svg.innerHTML)).toEqual(expected)
      frames(1)
      expect(coloursOf(svg.innerHTML)).toEqual(expected)
    }
  },
)

test('Should switch finishes without restarting a colour change', () => {
  const { svg, animation } = bring({ color: 'sky', finish: 'flat' })
  const next = { name: 'ada', color: 'cherry' } as const

  animation.update({ ...next, finish: 'flat' })
  frames(12)

  const midway = attr(svg, 'lit', 'stop-color')

  animation.update({ ...next, finish: 'pearl' })
  expect(attr(svg, 'lit', 'stop-color')).not.toBe(midway)
  animation.update({ ...next, finish: 'flat' })
  expect(attr(svg, 'lit', 'stop-color')).toBe(midway)
  frames(24)
  expect(attr(svg, 'lit', 'stop-color')).toBe(COLORS.cherry)
})

test('Should jump and land when it hops', () => {
  const { svg } = bring()

  frames(20)
  svg.play('hop')
  frames(10)

  expect(heightOf(svg)).toBeLessThan(-5)

  frames(80)

  expect(heightOf(svg)).toBe(0)
})

test('Should show its back halfway through a spin', () => {
  const { svg } = bring()

  svg.play('spin')
  frames(27)

  expect(attr(svg, 'eyeR', 'd')).toBe('')

  frames(60)

  expect(attr(svg, 'eyeR', 'd')).not.toBe('')
})

test('Should finish a turn before it starts another', () => {
  const { svg } = bring()

  svg.play('spin')
  frames(27)
  svg.play('spin')
  frames(1)

  expect(attr(svg, 'eyeR', 'd')).toBe('')
})

test('Should start a gesture over when it is played again', () => {
  const { svg } = bring({ state: {}, eyes: 'dot' })
  const heights: number[] = []

  frames(60)
  svg.play('nod')

  for (let frame = 0; frame < 30; frame++) {
    if (frame % 10 === 0) svg.play('nod')

    frames(1)
    heights.push(eyeOf(svg).y)
  }

  const nods = [0, 10, 20].map((from) => {
    return Math.max(...heights.slice(from, from + 10))
  })

  expect(nods[1]).toBeCloseTo(nods[2]!, 0)
  expect(nods[2]).toBeGreaterThan(heights[0]!)
})

test.each(CATALOG.gesture)(
  'Should stay in one piece however fast it is told to %s',
  (gesture) => {
    const { svg } = bring({ shape: 'circle' })

    for (let frame = 0; frame < 120; frame++) {
      svg.play(gesture)
      frames(1)

      const { width, height } = boxOf(skinOf(svg))

      expect(heightOf(svg)).toBeGreaterThan(-45)
      expect(Math.max(width, height)).toBeLessThan(110)
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(
        SMALLEST[gesture] ?? 48,
      )
    }
  },
)

test('Should stay in one piece when it becomes someone else all the time', () => {
  const { svg, animation } = bring()

  for (let frame = 0; frame < 120; frame++) {
    animation.update({ name: `ada ${frame}`, state: STATES[frame % 2] })
    frames(1)

    const { left, right, top, bottom } = boxOf(skinOf(svg))

    expect(Math.min(left, top)).toBeGreaterThan(-15)
    expect(Math.max(right, bottom)).toBeLessThan(115)
    expect(heightOf(svg)).toBeGreaterThan(-45)
  }
})

test('Should follow the hands that sculpt it without a shake', () => {
  const { svg, animation } = bring(sculpted(20))

  frames(60)

  const before = skinOf(svg)

  animation.update(sculpted(21))
  frames(2)

  expect(longestStep(before, skinOf(svg))).toBeLessThan(0.5)
})

test('Should repeat a gesture while the state lasts', () => {
  const { svg } = bring({ state: 'waiting' })

  expect(jumpsDuring(svg, 60 * 9)).toBe(3)
})

test('Should perform a gesture of your own', () => {
  const slide = defineGesture({ track: { x: [0, 20, 20, 0] } })
  const { svg } = bring({ state: {} })
  const { x } = boxOf(bodyOf(svg))

  svg.play(slide)
  frames(30)

  expect(boxOf(bodyOf(svg)).x).toBeGreaterThan(x + 15)

  frames(120)

  expect(boxOf(bodyOf(svg)).x).toBeCloseTo(x, 0)
})

test('Should take gestures of your own inside a state', () => {
  const leap = defineGesture({ seconds: 0.4, kick: { y: -112 } })
  const { svg, animation } = bring()

  animation.update({ name: 'ada', state: { enter: leap, every: [leap, 1] } })

  expect(jumpsDuring(svg, 60 * 3.5)).toBe(4)
})

test('Should come out of nothing if it pops before it is seen', () => {
  const { svg, screen } = wait()
  const { width } = boxOf(skinOf(svg))

  svg.play('pop')

  expect(boxOf(skinOf(svg)).width).toBeLessThan(width / 10)

  screen.show(true)
  frames(60)

  expect(boxOf(skinOf(svg)).width).toBeGreaterThan(width * 0.9)
})

test('Should not perform while nobody looks', () => {
  const { svg, screen } = bring()

  screen.show(false)
  svg.play('hop')
  screen.show(true)
  frames(8)

  expect(heightOf(svg)).toBe(0)
})

test.each(['moonwalk', 'constructor', 'toString', '__proto__'])(
  'Should ignore %s, a gesture it does not know',
  (gesture) => {
    const { svg } = bring({ state: 'offline' })

    frames(60)
    svg.play(gesture as never)

    expect(movesDuring(svg, 30)).toBe(false)
  },
)

test.each(WRONG_GESTURES)('Should survive a gesture like %o', (gesture) => {
  const { svg } = bring()
  const drawings: string[] = []

  svg.play(gesture as never)

  for (let frame = 0; frame < 90; frame++) {
    frames(1)
    drawings.push(svg.innerHTML)
  }

  expect(drawings.join('')).not.toMatch(/NaN|Infinity|undefined/)
  expect(boxOf(skinOf(svg)).height).toBeGreaterThan(40)
  expect(eyeOf(svg).width).toBeGreaterThan(2)

  svg.play('hop')
  frames(10)

  expect(heightOf(svg)).toBeLessThan(-5)
})

test('Should blink from time to time', () => {
  const { svg } = bring({ eyes: 'oval' })
  const heights = Array.from({ length: 60 * 8 }, () => {
    frames(1)

    return eyeOf(svg).height
  })

  expect(Math.min(...heights)).toBeLessThan(Math.max(...heights) * 0.5)
})

test('Should hold still when it is not animated', () => {
  const { svg, animation } = bring({ animate: false, color: 'sky' })
  const cancel = vi.spyOn(window, 'cancelAnimationFrame')

  svg.play('nod')

  expect(movesDuring(svg, 30)).toBe(false)

  animation.update({ name: 'ada', animate: false, color: 'cherry' })

  expect(svg.innerHTML).toContain(COLORS.cherry)
  expect(movesDuring(svg, 30)).toBe(false)
  expect(cancel).not.toHaveBeenCalled()
})

test('Should respect the preference for reduced motion', () => {
  const { svg, screen } = bring()

  screen.preferStillness(true)

  expect(movesDuring(svg, 30)).toBe(false)

  screen.preferStillness(false)

  expect(movesDuring(svg, 30)).toBe(true)
})

test('Should come to life only under the pointer', () => {
  const { svg } = bring({ animate: 'hover' })

  expect(movesDuring(svg, 30)).toBe(false)

  svg.dispatchEvent(pointAt('pointerenter'))

  expect(movesDuring(svg, 30)).toBe(true)

  svg.dispatchEvent(pointAt('pointerleave'))
  frames(300)

  expect(movesDuring(svg, 30)).toBe(false)
})

test('Should give way where it is pressed and hop when released', () => {
  const { svg } = bring({ interactive: true, shape: 'circle' })

  frames(10)

  const relaxed = boxOf(skinOf(svg))

  svg.dispatchEvent(pointAt('pointerenter'))
  svg.dispatchEvent(pointAt('pointerdown', 40, 0))
  frames(15)

  const pressed = boxOf(skinOf(svg))

  expect(pressed.right).toBeLessThan(relaxed.right - 3)
  expect(pressed.left).toBeLessThan(relaxed.left + 1)

  svg.dispatchEvent(pointAt('pointerup', 40, 0))
  frames(8)

  expect(heightOf(svg)).toBeLessThan(-3)
})

test('Should take its fur along when it is pressed and let go', () => {
  const { svg } = bring({ finish: 'plush', interactive: true })
  const hair = svg.querySelector('[data-b=coat0] use')!
  const tallness = () => numbersOf(attr(svg, 'pelt', 'transform'))[3]!
  const resting = tallness()

  svg.dispatchEvent(pointAt('pointerdown', 40, 0))
  frames(15)
  svg.dispatchEvent(pointAt('pointerup', 40, 0))

  const bounce = Array.from({ length: 30 }, () => {
    frames(1)

    return Math.abs(tallness() - resting)
  })

  frames(90)

  expect(Math.max(...bounce)).toBeGreaterThan(0.05)
  expect(tallness()).toBeCloseTo(resting, 1)
  expect(hair).toBeInstanceOf(SVGElement)
  expect(svg.querySelector('[data-b=coat0] use')).toBe(hair)
})

test('Should let loose hair trail behind a hop and settle down', () => {
  const { svg } = bring({ finish: 'plush' })
  const lagOf = () => numbersOf(attr(svg, 'wisps', 'transform'))[1]!

  frames(30)
  svg.play('hop')

  const lags = Array.from({ length: 60 }, () => {
    frames(1)

    return lagOf()
  })

  frames(120)

  expect(Math.max(...lags)).toBeGreaterThan(1)
  expect(Math.min(...lags)).toBeLessThan(-1)
  expect(Math.abs(lagOf())).toBeLessThan(0.3)
})

test.each([
  ['crochet', 'strand', 'd'],
  ['fuzz', 'coat2', 'transform'],
] as const)(
  'Should move and dye the %s surface without rebuilding it',
  (finish, key, change) => {
    const look = { name: 'ada', finish, shape: 'circle' } as const
    const { svg, animation } = bring({ ...look, color: 'sky' })
    const surface = svg.querySelector(`[data-b=${key}]`)
    const start = attr(svg, key, change)

    animation.update({ ...look, color: ['rose', 'honey'] })
    svg.lookAt({ x: 300, y: 40 })
    frames(40)

    expect(attr(svg, key, change)).not.toBe(start)
    expect(attr(svg, 'deep', 'stop-color')).toBe(COLORS.honey)
    expect(svg.querySelector(`[data-b=${key}]`)).toBe(surface)
  },
)

test.each(['plush', 'crochet', 'fuzz'] as const)(
  'Should roll a %s bot upright when its work is over, without a jump',
  (finish) => {
    const look = { name: 'ada', shape: 'star', finish } as const
    const { svg, animation } = bring({ ...look, state: 'working' })
    const turnOf = () => {
      const [, turn] = /rotate\(([^)]+)\)/.exec(attr(svg, 'pelt', 'transform'))!

      return Number(turn)
    }

    frames(115)

    const turns = [turnOf()]

    animation.update({ ...look, state: 'idle' })

    for (let frame = 0; frame < 120; frame++) {
      frames(1)
      turns.push(turnOf())
    }

    const steps = turns
      .slice(1)
      .map((turn, index) => apart(turns[index]!, turn))

    expect(apart(turns[0]!, 0)).toBeGreaterThan(60)
    expect(Math.max(...steps)).toBeLessThan(40)
    expect(apart(turns.at(-1)!, 0)).toBeLessThan(2)
  },
)

test('Should dye the fur along with the rest', () => {
  const { svg, animation } = bring({ finish: 'plush', color: 'sky' })
  const before = attr(svg, 'shine', 'stroke')

  animation.update({ name: 'ada', finish: 'plush', color: 'cherry' })
  frames(10)

  const halfway = attr(svg, 'shine', 'stroke')

  frames(60)

  expect(halfway).not.toBe(before)
  expect(attr(svg, 'shine', 'stroke')).not.toBe(halfway)

  const { svg: fresh } = bring({ finish: 'plush', color: 'cherry' })

  expect(attr(svg, 'shine', 'stroke')).toBe(attr(fresh, 'shine', 'stroke'))
  expect(attr(svg, 'lit', 'stop-color')).toBe(attr(fresh, 'lit', 'stop-color'))
})

test('Should not mind being pressed unless it is interactive', () => {
  const { svg } = bring({ shape: 'circle' })

  svg.dispatchEvent(pointAt('pointerdown', 40, 0))
  frames(15)
  svg.dispatchEvent(pointAt('pointerup', 40, 0))
  frames(8)

  expect(heightOf(svg)).toBe(0)
})

test('Should keep still when it is pressed without animation', () => {
  const { svg } = bring({ interactive: true, animate: false })

  svg.dispatchEvent(pointAt('pointerdown', 40, 0))
  svg.dispatchEvent(pointAt('pointerup', 40, 0))

  expect(movesDuring(svg, 30)).toBe(false)
})

test('Should turn towards the pointer when it follows it', () => {
  const { svg } = bring({ follow: true, eyes: 'dot', state: {} })

  frames(30)

  const ahead = eyeOf(svg).x

  dispatchEvent(pointAt('pointermove', 900))
  frames(60)

  expect(eyeOf(svg).x).toBeGreaterThan(ahead + 4)

  dispatchEvent(pointAt('pointermove', -900))
  frames(60)

  expect(eyeOf(svg).x).toBeLessThan(ahead - 4)

  document.dispatchEvent(new MouseEvent('pointerout'))
  frames(120)

  expect(eyeOf(svg).x).toBeCloseTo(ahead, 0)
})

test('Should keep looking while the pointer goes over the page', () => {
  const { svg } = bring({ follow: true, eyes: 'dot', state: {} })
  const { body } = document

  frames(30)

  const ahead = eyeOf(svg).x

  dispatchEvent(pointAt('pointermove', 900))
  document.dispatchEvent(new MouseEvent('pointerout', { relatedTarget: body }))
  frames(60)

  expect(eyeOf(svg).x).toBeGreaterThan(ahead + 4)
})

test('Should not chase a finger that has left the screen', () => {
  const { svg } = bring({ follow: true, eyes: 'dot', state: {} })
  const swipe = { clientX: 900, pointerType: 'touch' }

  frames(30)

  const ahead = eyeOf(svg).x

  dispatchEvent(new PointerEvent('pointermove', { ...swipe, buttons: 1 }))
  frames(60)

  expect(eyeOf(svg).x).toBeGreaterThan(ahead + 4)

  dispatchEvent(new PointerEvent('pointermove', { ...swipe, buttons: 0 }))
  frames(120)

  expect(eyeOf(svg).x).toBeCloseTo(ahead, 0)
})

test('Should read the level again on every frame', () => {
  let level = 0

  const { svg } = bring({ state: 'speaking', level: () => level })

  frames(60)

  const quiet = boxOf(skinOf(svg)).height

  level = 1
  frames(40)

  expect(boxOf(skinOf(svg)).height).toBeGreaterThan(quiet + 5)
})

test('Should live at the speed it is told to', () => {
  const { svg } = bring({ speed: 0.25 })

  svg.play('hop')
  frames(40)

  expect(heightOf(svg)).toBeLessThan(-3)
})

test('Should not go back in time', () => {
  const { svg } = bring({ speed: -1 })

  expect(movesDuring(svg, 30)).toBe(false)
})

test('Should do nothing when the options are the same', () => {
  const { svg, animation } = bring({ animate: false })
  const { firstChild } = svg

  animation.update({ name: 'ada', animate: false })

  expect(svg.firstChild).toBe(firstChild)
})

test('Should not restart a state that is written inline', () => {
  const { svg, animation } = bring({ state: { enter: 'hop' } })

  frames(60)
  animation.update({ name: 'ada', state: { enter: 'hop' } })
  frames(8)

  expect(heightOf(svg)).toBe(0)

  animation.update({ name: 'ada', state: 'happy' })
  frames(8)

  expect(heightOf(svg)).toBeLessThan(-3)
})

test('Should clean up after itself', () => {
  const { svg, animation, screen } = bring()

  expect(screen.observed()).toBe(1)

  animation.stop()

  expect(screen.observed()).toBe(0)
  expect(movesDuring(svg, 30)).toBe(false)
  expect(vi.getTimerCount()).toBe(0)
})

test('Should give every living bot its own ids', () => {
  const { svg } = bring()
  const twin = createSvg()

  running.push(animateBotijo(twin, { name: 'ada' }))

  expect(svg.querySelector('clipPath')!.id).not.toBe(
    twin.querySelector('clipPath')!.id,
  )
})

/** Brings to life a bot that a server has drawn. */
const wakeUp = (options: BotijoOptions = {}): Scene => {
  const screen = fakeScreen()
  const svg = createSvg() as BotijoElement

  svg.innerHTML = stillMarkup({ name: 'ada', ...options })

  const animation = animateBotijo(svg, { name: 'ada', ...options }, true)

  running.push(animation)

  return { svg, animation, screen }
}

test('Should leave a drawing alone until it has to change', () => {
  const { svg, screen } = wakeUp({ state: 'idle' })
  const drawing = svg.innerHTML

  frames(5)
  expect(svg.innerHTML).toBe(drawing)

  screen.show(false)
  frames(5)
  expect(svg.innerHTML).toBe(drawing)

  screen.show(true)
  frames(30)
  expect(svg.innerHTML).not.toBe(drawing)
})

test('Should not draw again a bot that is drawn and does not move', () => {
  const { svg, animation, screen } = wakeUp({ animate: false })
  const drawing = svg.innerHTML

  screen.show(true)
  frames(30)
  expect(svg.innerHTML).toBe(drawing)

  animation.update({ name: 'ada', animate: false, state: 'love' })
  expect(svg.innerHTML).not.toBe(drawing)
})

test('Should jump from the drawing that was there', () => {
  const { svg, screen } = wakeUp({ state: 'idle', shape: 'circle' })

  screen.show(true)
  svg.play('hop')
  frames(12)

  expect(heightOf(svg)).toBeLessThan(-3)
})

/** How many times a calm bot of some width is drawn in a second. */
const drawingsOf = (width: number): number => {
  const { svg, animation, screen } = wait({ state: 'idle', shape: 'circle' })
  const drawings = new Set<string>()

  vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, width, width),
  )
  screen.show(true)

  for (let frame = 0; frame < 60; frame++) {
    frames(1)
    drawings.add(svg.innerHTML)
  }

  animation.stop()

  return drawings.size
}

test('Should not draw what nobody can see on a small bot', () => {
  const [small, large] = [drawingsOf(20), drawingsOf(900)]

  expect(small).toBeGreaterThan(2)
  expect(small).toBeLessThan(large / 2)
})
