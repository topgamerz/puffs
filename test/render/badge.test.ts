import { expect, test } from 'vitest'
import type {
  BadgeCorner,
  BotijoOptions,
  Outline,
  Point,
} from '../../src/index.ts'
import {
  CATALOG,
  COLORS,
  defineShape,
  defineState,
  poseOf,
  renderBotijo,
} from '../../src/index.ts'
import { numbersOf } from '../helpers.ts'

const badgeIn = (options: BotijoOptions): Element | null => {
  const doc = new DOMParser().parseFromString(
    renderBotijo(options),
    'image/svg+xml',
  )

  return doc.querySelector('[data-b=badge]')
}

test('Should give a warning a badge that can be replaced or hidden', () => {
  const state = 'warning'
  const inherited = defineState({ from: state })

  expect(poseOf({ state }).badge?.kind).toBe('warning')
  expect(poseOf({ state: inherited }).badge?.kind).toBe('warning')
  expect(badgeIn({ state })).not.toBeNull()
  expect(badgeIn({ state, badge: 'none' })).toBeNull()
  expect(poseOf({ state: inherited, badge: 'success' }).badge?.kind).toBe(
    'success',
  )
})

test('Should keep existing states unchanged and allow a badge on any of them', () => {
  expect(badgeIn({ state: 'error' })).toBeNull()
  expect(badgeIn({ state: 'success' })).toBeNull()
  const plain = poseOf({ state: 'thinking' })
  const marked = poseOf({ state: 'thinking', badge: 'error' })

  expect(marked.body).toEqual(plain.body)
  expect(marked.eyes).toEqual(plain.eyes)
  expect(marked.badge).toMatchObject({
    kind: 'error',
    color: COLORS.cherry,
    corner: 'top-right',
  })
  expect(poseOf({ state: defineState({ badge: 'info' }) }).badge?.kind).toBe(
    'info',
  )
})

test.each(CATALOG.badge.filter((kind) => kind !== 'none'))(
  'Should draw %s with no font or pointer target',
  (badge) => {
    const group = badgeIn({ badge, finish: 'fuzz' })

    expect(group!.getAttribute('pointer-events')).toBe('none')
    expect(group!.querySelector('text')).toBeNull()
    expect(group!.closest('[mask], [clip-path]')).toBeNull()
    const cut = group!.querySelector('path[id$="-pin"]')!
    const segments = cut.getAttribute('d')!.split('M').length - 1
    expect(segments).toBe(
      ['question', 'exclamation', 'warning', 'info'].includes(badge) ? 2 : 1,
    )
    expect(group!.querySelector('path[stroke$="-tone)"]')).not.toBeNull()
    expect(group!.querySelector('clipPath use')!.getAttribute('href')).toBe(
      `#${cut.id}`,
    )
  },
)

test('Should let the colour of the badge change without repainting the body', () => {
  const options = { color: 'honey', state: 'warning' } as const
  const dark = poseOf({ ...options, badgeColor: '#012' })
  const light = poseOf({ ...options, badgeColor: 'milk' })

  expect(dark.colors).toEqual(light.colors)
  expect(dark.badge).toMatchObject({ color: '#012', ink: '#012' })
  expect(light.badge).toMatchObject({ color: COLORS.milk, ink: COLORS.milk })
  expect(
    badgeIn({ ...options, badgeColor: 'milk' })!.querySelector(
      `stop[stop-color="${COLORS.milk}"]`,
    ),
  ).not.toBeNull()
})

test('Should dye both parts of a sign with the chosen colour', () => {
  for (const badgeColor of [...CATALOG.color, '#55aa99', '#aaaa55'] as const) {
    const { badge } = poseOf({ badge: 'info', badgeColor })
    expect(badge!.ink).toBe(badge!.color)
    expect(badge!.strokes).toHaveLength(1)
    expect(badge!.strokes[0]).toHaveLength(1)
    expect(badge!.strokeWidth).toBeGreaterThan(0)
  }
})

test('Should ignore unknown badges, corners and colours', () => {
  const bad = {
    badge: 'constructor',
    badgeCorner: 'top',
    badgeColor: 'url(#a)',
  } as unknown as BotijoOptions

  expect(renderBotijo(bad)).toBe(renderBotijo())
  expect(renderBotijo({ ...bad, state: 'warning' })).toBe(
    renderBotijo({ state: 'warning' }),
  )
})

/** Find a separating line by projecting both contours onto each axis. */
const between = (shape: Outline, eye: Outline): number =>
  Math.max(
    ...Array.from({ length: 72 }, (_, i) => {
      const angle = (i * Math.PI) / 36
      const x = Math.cos(angle)
      const y = Math.sin(angle)
      const project = ([a, b]: Point): number => a * x + b * y
      return Math.min(...eye.map(project)) - Math.max(...shape.map(project))
    }),
  )

const toward = (corner: BadgeCorner) => ({
  x: corner.endsWith('right') ? 1000 : -1000,
  y: corner.startsWith('bottom') ? 1000 : -1000,
})

test.each(CATALOG.badgeCorner)(
  'Should stay on the %s and clear the eyes looking at it',
  (badgeCorner) => {
    const lookAt = toward(badgeCorner)

    for (const shape of CATALOG.shape) {
      const options = {
        shape,
        badgeCorner,
        lookAt,
        size: 32,
        eyes: 'big',
        state: 'confused',
        badge: 'question',
      } as const
      const { badge, eyes } = poseOf(options)
      const [x, y] = badge!.center
      const [dot] = badge!.strokes[0]!
      const gap = Math.min(...eyes.map((eye) => between(badge!.outline, eye)))
      const clear =
        Math.min(
          ...eyes.flat().map(([a, b]) => Math.hypot(a - dot![0], b - dot![1])),
        ) -
        badge!.strokeWidth / 2

      expect((x - 50) * lookAt.x).toBeGreaterThan(0)
      expect((y - 50) * lookAt.y).toBeGreaterThan(0)
      expect(Math.min(clear, gap)).toBeGreaterThan(1 + badge!.borderWidth / 2)
    }
  },
)

test('Should make room for the whole sign at the edge of a still image', () => {
  const options = {
    shape: 'triangle',
    eyes: 'big',
    state: 'sad',
    badge: 'error',
    badgeCorner: 'bottom-right',
    lookAt: toward('bottom-right'),
    size: 32,
  } as const
  const svg = renderBotijo(options)
  const [left, top, width, height] = numbersOf(
    /viewBox="([^"]+)"/.exec(svg)![1]!,
  )
  const { badge } = poseOf(options)
  const [x, y] = badge!.center
  const radius = badge!.radius + badge!.borderWidth / 2

  expect(width).toBeGreaterThan(100)
  expect(x + radius).toBeLessThanOrEqual(left! + width! + 0.02)
  expect(y + radius).toBeLessThanOrEqual(top! + height! + 0.02)
})

test('Should keep a finite position even when a custom pose moves the edge out of reach', () => {
  const { badge } = poseOf({
    shape: 'cat',
    badge: 'warning',
    pose: { puff: 600, tilt: 17 },
  })

  expect(badge!.center.every(Number.isFinite)).toBe(true)
})

const notched = {
  name: 'ada',
  shape: defineShape({
    contour: [
      [0, 0],
      [3, 0],
      [3, 5],
      [7, 5],
      [7, 8],
      [0, 8],
    ],
  }),
  state: 'reading',
  eyes: 'big',
  size: 32,
} as const

test('Should fit a narrow warning between a notch and an eye', () => {
  const { badge, body, eyes } = poseOf({
    ...notched,
    badge: 'warning',
    badgeCorner: 'bottom-right',
    pose: { tilt: 210 },
  })
  const {
    center: [x, y],
    outline,
    radius,
  } = badge!
  const distance = ([u, v]: Point) => Math.hypot(x - u, y - v)

  // The enclosing circle overlaps an eye. Moving the sign far enough
  // to clear that whole circle would move the sign off the body.
  expect(Math.min(...eyes.flat().map(distance))).toBeLessThan(radius)
  for (const eye of eyes) expect(between(outline, eye)).toBeGreaterThan(1)
  expect(Math.min(...body.map(distance))).toBeLessThan(
    Math.min(...outline.map(distance)),
  )
})

// Midpoints lie on the painted curve. The control points can lie outside it.
const midpoints = (points: Outline) =>
  points.map(([x, y], i): Point => {
    const [a, b] = points[(i + 1) % points.length]!
    return [(x + a) / 2, (y + b) / 2]
  })

test('Should keep the top of a warning on a narrow corner as it turns past an eye', () => {
  const { badge, body, eyes } = poseOf({
    ...notched,
    badge: 'warning',
    badgeCorner: 'bottom-left',
    pose: { roll: (51 * Math.PI) / 180 },
  })

  const edge = midpoints(body)
  const inside = ([x, y]: Point) => {
    let crossings = 0
    edge.forEach(([a, b], i) => {
      const [u, v] = edge[(i + 1) % edge.length]!
      const crosses = b > y !== v > y
      if (crosses && x < a + ((y - b) * (u - a)) / (v - b)) crossings++
    })
    return crossings % 2 === 1
  }
  expect(midpoints(badge!.outline).some(inside)).toBe(true)
  for (const eye of eyes)
    expect(between(badge!.outline, eye)).toBeGreaterThan(1)
})

test('Should stay attached to a notched logo through a turn', () => {
  for (const badgeCorner of CATALOG.badgeCorner) {
    for (let degree = 0; degree < 360; degree += 5) {
      const { badge, body, eyes } = poseOf({
        ...notched,
        badge: 'dot',
        badgeCorner,
        pose: { roll: (degree * Math.PI) / 180 },
      })
      const [x, y] = badge!.center
      const radius = badge!.radius + badge!.borderWidth / 2
      const near = ([u, v]: Point) => Math.hypot(x - u, y - v)

      expect(Math.min(...body.map(near))).toBeLessThan(radius)
      expect(Math.min(...eyes.flat().map(near))).toBeGreaterThan(radius)
    }
  }
})
