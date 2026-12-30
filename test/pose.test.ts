// @vitest-environment node
import { expect, test, vi } from 'vitest'
import { blob } from '../src/core/geometry.ts'
import type { BotijoOptions, Point, PoseOptions } from '../src/index.ts'
import {
  CATALOG,
  COLORS,
  defineShape,
  defineState,
  poseOf,
  renderBotijo,
} from '../src/index.ts'

const logo = defineShape({
  contour: [
    [0, -4],
    [3, 0],
    [0, 6],
    [-3, 0],
  ],
})

const inset = ([x, y]: Point): Point => [6 + 0.88 * x, 1 + 0.88 * y]

test('Should give a renderer plain data without a browser', () => {
  const drawing = poseOf({ shape: logo, state: 'warning', shadow: true })
  const text = JSON.stringify(drawing)

  expect(typeof document).toBe('undefined')
  expect(JSON.parse(text)).toEqual(drawing)
  expect(text).not.toMatch(/<svg|<path|NaN|Infinity|currentColor/)
  expect(drawing.body).toHaveLength(72)
  expect(drawing.eyes.map((eye) => eye.length)).toEqual([32, 32])
  expect(drawing.glints).toHaveLength(2)
  expect(drawing.badge?.kind).toBe('warning')
  expect(drawing.shadow?.opacity).toBeGreaterThan(0)
  expect(poseOf()).toEqual(poseOf({}))
})

test('Should give the very curves and colours of the still SVG', () => {
  const options: BotijoOptions = {
    name: 'ada',
    shape: logo,
    color: ['mint', '#38e'],
    state: 'thinking',
    lookAt: { x: 40, y: 3 },
  }
  const svg = renderBotijo(options)
  const { body, eyes, pose, colors } = poseOf(options)
  const local = ([x, y]: Point): Point => [x - pose.x, y - pose.y - pose.float]

  for (const outline of [body, ...eyes]) {
    expect(svg).toContain(`d="${blob(outline.map(local))}"`)
  }

  for (const color of [
    colors.base,
    colors.lit,
    colors.deep,
    colors.rim,
    colors.ink,
  ]) {
    expect(svg).toContain(color)
  }
})

test('Should sample time directly, including zero, and apply pose overrides last', () => {
  const options: PoseOptions = {
    state: defineState({
      still: 0.7,
      motion: (pose, { time, since }) => {
        pose.x = time * 4
        pose.tilt = since * 2
      },
    }),
  }

  expect(poseOf(options).pose).toMatchObject({ x: 2.8, tilt: 1.4 })
  expect(poseOf({ ...options, time: 0 }).pose).toMatchObject({ x: 0, tilt: 0 })
  expect(
    poseOf({ ...options, time: 2, pose: { x: 1, tilt: Number.NaN } }).pose,
  ).toMatchObject({ x: 1, tilt: 4 })
  expect(poseOf({ ...options, time: Infinity })).toEqual(poseOf(options))
  expect(poseOf({ state: 'thinking', time: 0 }).body).not.toEqual(
    poseOf({ state: 'thinking', time: 1 }).body,
  )
})

test('Should read inputs once and report a hidden eye as an empty outline', () => {
  const level = vi.fn<() => number>(() => 1)
  const lookAt = vi.fn<() => { x: number; y: number }>(() => ({ x: 0, y: 64 }))
  const speaking = poseOf({ state: 'speaking', level, lookAt })
  const turned = poseOf({ pose: { yaw: Math.PI } })

  expect(level).toHaveBeenCalledOnce()
  expect(lookAt).toHaveBeenCalledOnce()
  expect(speaking.pose.yaw).toBeLessThan(0)
  expect(speaking.pose.float).toBeCloseTo(-2.4)
  expect(turned.eyes).toEqual([[], []])
  expect(turned.glints).toEqual([])
  expect(turned.badge).toBeNull()
  expect(turned.shadow).toBeNull()
})

test('Should place body, eyes, glints and sign together when making room for a shadow', () => {
  const options = { badge: 'question', pose: { x: -12, y: -20 } } as const
  const plain = poseOf(options)
  const shaded = poseOf({ ...options, shadow: true })

  expect(shaded.body).toEqual(plain.body.map(inset))
  expect(shaded.eyes[0]).toEqual(plain.eyes[0].map(inset))
  expect(shaded.badge!.center).toEqual(inset(plain.badge!.center))
  expect(shaded.badge!.outline).toEqual(
    plain
      .badge!.outline.map(inset)
      .map(([x, y]) => [expect.closeTo(x, 8), expect.closeTo(y, 8)]),
  )
  expect(shaded.badge!.colors).toEqual(plain.badge!.colors)
  expect(shaded.badge!.strokeWidth).toBeCloseTo(plain.badge!.strokeWidth * 0.88)
  expect(shaded.badge!.strokes[0]![0]![0]).toBeCloseTo(
    inset(plain.badge!.strokes[0]![0]!)[0],
  )
  expect(shaded.glints[0]!.rx).toBeCloseTo(plain.glints[0]!.rx * 0.88)
  expect(shaded.shadow!.cy).toBeGreaterThan(
    Math.max(...shaded.body.map(([, y]) => y)),
  )
  expect(shaded.viewBox[1]).toBeLessThan(0)
})

test('Should resolve tint, finish and eye ink for a renderer without CSS', () => {
  const options = {
    shape: defineShape({ radii: [5, 4, 5, 4] }),
    color: 'mint',
  } as const
  const line = poseOf({ ...options, finish: 'line' })
  const flat = poseOf({ ...options, finish: 'flat' })
  const offline = poseOf({ ...options, state: 'offline' })

  expect(line.colors.ink).toBe(COLORS.mint)
  expect(line.lineWidth).toBe(5)
  expect(flat.lineWidth).toBe(0)
  expect(flat.glints).toEqual([])
  expect(flat.colors.paint).toEqual([COLORS.mint, COLORS.mint])
  expect(offline.colors.paint).not.toEqual(flat.colors.paint)
  expect(poseOf({ ...options, finish: 'glass' }).colors.ink).toBe('#000000')
  expect(poseOf({ ...options, finish: 'plush' }).glints).toHaveLength(2)
})

test.each(CATALOG.state)(
  'Should keep all coordinates finite in %s',
  (state) => {
    for (const finish of CATALOG.finish) {
      const sample = poseOf({
        state,
        finish,
        badge: 'warning',
        time: 0.4,
        shadow: true,
      })

      expect(JSON.stringify(sample)).not.toMatch(/null|NaN|Infinity/)
    }
  },
)

test('Should keep the eyes and badge finite on a body with very deep notches', () => {
  const radii = Array.from({ length: 72 }, (_, i) => (i % 6 ? 1e-9 : 1))
  const options = {
    shape: defineShape({ radii }),
    state: 'sleeping',
    shadow: true,
    badge: 'question',
  } as const

  expect(JSON.stringify(poseOf(options))).not.toContain('null')
  expect(renderBotijo(options)).not.toMatch(/NaN|Infinity/)
})
