import { expect, test } from 'vitest'
import { CATALOG } from '../../src/catalog.ts'
import { defineShape } from '../../src/core/define-shape.ts'
import { blob } from '../../src/core/geometry.ts'
import type { Eyes } from '../../src/core/traits.ts'
import { lookOf } from '../../src/look.ts'
import { formOf, morph } from '../../src/motion/form.ts'
import type { Pose } from '../../src/motion/pose.ts'
import { REST } from '../../src/motion/pose.ts'
import type { Gaze, Outline } from '../../src/render/eyes.ts'
import { gazeOf } from '../../src/render/eyes.ts'
import type { Finish } from '../../src/render/finishes.ts'
import { paintFrame } from '../../src/render/frame.ts'
import type { Glyph } from '../../src/render/glyphs.ts'
import { EYE_POINTS } from '../../src/render/glyphs.ts'
import type { Frame } from '../../src/render/nodes.ts'
import { INTACT } from '../../src/still.ts'
import { boxOf, depthOf, frameOf, randomShape, spotsOf } from '../helpers.ts'

const GLYPHS: Glyph[] = ['heart', 'star', 'cross', 'swirl', 'chevron']

/** As far as a bot turns when it follows the pointer into a corner. */
const DIRECTIONS = [
  [0, 0],
  [0.62, 0],
  [-0.62, 0],
  [0.6, 0.48],
  [-0.6, 0.48],
  [0.6, -0.48],
  [-0.6, -0.48],
] as const

const depthOfEyes = ({ skin, eyeL, eyeR }: Frame): number => {
  const outline = spotsOf(String(skin!.d))
  const eyes = [eyeL, eyeR].flatMap((eye) => spotsOf(String(eye!.d)))

  return Math.min(...eyes.map((spot) => depthOf(outline, spot)))
}

const eyesIn = ({ eyeL, eyeR }: Frame): number => {
  return [eyeL, eyeR].filter((eye) => eye!.d).length
}

const look = (eyes: Eyes, pose: Partial<Pose> = {}): Gaze => {
  return gazeOf(eyes, { ...REST, ...pose }, 0)
}

const eyeOf = (pose: Partial<Pose>, key = 'eyeR') => {
  const frame = frameOf({ shape: 'circle', eyes: 'pill' }, pose)

  return boxOf(spotsOf(String(frame[key]!.d)))
}

const become = (glyph: Glyph, time: number): Gaze => {
  return gazeOf('pill', { ...REST }, time, glyph)
}

const middleOf = ([outline]: Gaze): number => {
  return boxOf(outline.filter(([x]) => Math.abs(x) < 1.5)).y
}

const topAt = ([outline]: Gaze, side: -1 | 1): number => {
  return Math.min(...outline.filter(([x]) => x * side > 2.5).map(([, y]) => y))
}

/** Which way an outline points: where its middle is, on the side or not. */
const tipOf = (outline: Outline): number => {
  const spots = outline.filter(([, y]) => Math.abs(y) < 1.5)

  return boxOf(spots).x
}

const sparksOf = (pose: Partial<Pose>) => {
  return frameOf({ eyes: 'oval' }, pose).sparks!.d
}

const inkOf = (finish: Finish) => {
  return frameOf({ color: '#3b6cff', finish }).eyeL!.fill
}

test('Should be able to turn any pair of eyes into any other', () => {
  const pairs = [
    ...CATALOG.eyes.map((eyes) => look(eyes)),
    ...GLYPHS.map((glyph) => become(glyph, 0)),
  ]

  for (const outline of pairs.flat()) expect(outline).toHaveLength(EYE_POINTS)
})

test.each(CATALOG.eyes)('Should leave a slit when %s eyes close', (eyes) => {
  const open = boxOf(look(eyes)[0])
  const closed = boxOf(look(eyes, { open: 0 })[0])

  expect(closed.height).toBeLessThan(open.height * 0.2)
  expect(closed.height).toBeGreaterThan(0.5)
  expect(closed.width).toBeCloseTo(open.width, 0)
})

test('Should wink with one eye at a time', () => {
  const [left, right] = look('oval', { wink: 1 })

  expect(boxOf(left).height).toBeGreaterThan(boxOf(right).height * 3)

  const [other, open] = look('oval', { wink: -1 })

  expect(boxOf(open).height).toBeGreaterThan(boxOf(other).height * 3)
})

test('Should bend the eyes up when happy and down when asleep', () => {
  expect(middleOf(look('pill', { arc: 1 }))).toBeLessThan(-1)
  expect(middleOf(look('pill', { arc: -1 }))).toBeGreaterThan(1)
})

test('Should lower the inner side of the eyelids when angry', () => {
  const angry = look('oval', { slant: 1 })
  const sad = look('oval', { slant: -1 })

  expect(topAt(angry, 1)).toBeGreaterThan(topAt(angry, -1) + 1)
  expect(topAt(sad, 1)).toBeLessThan(topAt(sad, -1) - 1)
})

test('Should spin a swirl and hold the other glyphs still', () => {
  expect(become('swirl', 0)).not.toEqual(become('swirl', 0.2))
  expect(become('heart', 0)).toEqual(become('heart', 0.2))
})

test('Should squeeze both chevrons towards each other', () => {
  const [left, right] = become('chevron', 0)

  expect(tipOf(left)).toBeGreaterThan(2)
  expect(tipOf(right)).toBeLessThan(-2)
})

test('Should look around with the whole face', () => {
  const ahead = eyeOf({ yaw: 0, pitch: 0 })

  expect(eyeOf({ yaw: 0.4, pitch: 0 }).x).toBeGreaterThan(ahead.x + 5)
  expect(eyeOf({ yaw: -0.4, pitch: 0 }).x).toBeLessThan(ahead.x - 5)
  expect(eyeOf({ yaw: 0, pitch: 0.3 }).y).toBeLessThan(ahead.y - 5)
})

test('Should keep the eyes inside of any body, wherever they look', () => {
  const shapes = [
    ...CATALOG.shape,
    ...Array.from({ length: 40 }, (_, seed) => defineShape(randomShape(seed))),
  ]

  for (const shape of shapes) {
    for (const [yaw, pitch] of DIRECTIONS) {
      const frame = frameOf({ shape, eyes: 'dot' }, { yaw, pitch })

      expect(depthOfEyes(frame)).toBeGreaterThan(0)
      expect(eyesIn(frame)).toBeGreaterThan(yaw ? 0 : 1)
    }
  }
})

test.each(CATALOG.eyes)('Should keep %s eyes inside when they grow', (eyes) => {
  for (const shape of ['star', 'cloud', 'diamond', 'heart'] as const) {
    for (const [yaw, pitch] of DIRECTIONS) {
      const frame = frameOf({ shape, eyes }, { yaw, pitch, grow: 1.5 })

      expect(depthOfEyes(frame)).toBeGreaterThan(0)
    }
  }
})

test('Should slide the eyes along the edge without a jerk', () => {
  for (const shape of ['heart', 'flower', 'diamond'] as const) {
    const spots = Array.from({ length: 180 }, (_, step) => {
      const turn = step / 30
      const yaw = Math.cos(turn) * 0.6
      const pitch = Math.sin(turn) * 0.5

      return boxOf(spotsOf(String(frameOf({ shape }, { yaw, pitch }).eyeR!.d)))
    })

    for (const [index, { x, y }] of spots.slice(1, -1).entries()) {
      const before = spots[index]!
      const after = spots[index + 2]!
      const jerk = [before.x + after.x - x * 2, before.y + after.y - y * 2]

      expect(Math.hypot(...jerk)).toBeLessThan(0.2)
    }
  }
})

test.each(CATALOG.eyes)('Should never let %s eyes touch each other', (eyes) => {
  const lines = [0, 30, 60, 90].map((degrees) => {
    const x = Math.cos((degrees * Math.PI) / 180) * 40
    const y = Math.sin((degrees * Math.PI) / 180) * 40

    return defineShape({
      parts: [
        [-x, -y, 1],
        [x, y, 1],
      ],
    })
  })

  for (const shape of [...lines, ...CATALOG.shape]) {
    for (const pitch of [-1.2, -0.4, 0, 0.4, 1.2]) {
      const frame = frameOf({ shape, eyes }, { pitch, grow: 1.3 })
      const left = boxOf(spotsOf(String(frame.eyeL!.d)))
      const right = boxOf(spotsOf(String(frame.eyeR!.d)))

      expect(eyesIn(frame)).toBe(2)
      expect(right.left - left.right).toBeGreaterThan(1)
    }
  }
})

test('Should hold the eyes in place while they blink', () => {
  for (const shape of ['star', 'diamond', 'cloud'] as const) {
    const [open, closed] = [1, 0].map((lid) => {
      const pose = { yaw: 0.5, pitch: 0.3, open: lid }
      const frame = frameOf({ shape, eyes: 'pill' }, pose)

      return boxOf(spotsOf(String(frame.eyeL!.d))).x
    })

    expect(closed).toBeCloseTo(open!, 0)
  }
})

test('Should be able to look straight up and straight down', () => {
  for (const pitch of [Math.PI / 2, -Math.PI / 2]) {
    expect(JSON.stringify(frameOf({}, { pitch }))).not.toContain('NaN')
  }
})

test('Should keep the eyes inside while a body becomes another', () => {
  const names = ['bear', 'diamond', 'pill', 'bunny', 'cloud', 'star'] as const
  const moment = {
    gaze: look('dot'),
    glyph: undefined,
    time: 0,
    dent: INTACT,
    gleam: 0,
    lag: [0, 0],
  } as const

  for (const [index, name] of names.entries()) {
    const before = lookOf({ shape: names.at(index - 1)! }, 'id')
    const { rig } = lookOf({ shape: name, eyes: 'dot' }, 'id')
    const form = formOf(before.rig.figure)

    while (morph(form, rig.figure, 1 / 20)) {
      for (const [yaw, pitch] of DIRECTIONS) {
        const between = { ...rig, figure: form.figure }
        const frame = paintFrame(between, { ...REST, yaw, pitch }, moment, blob)

        expect(depthOfEyes(frame)).toBeGreaterThan(0)
        expect(eyesIn(frame)).toBe(2)
      }
    }
  }
})

test('Should lose sight of the eyes when it turns its back', () => {
  const { eyeL, eyeR, sparks } = frameOf({ shape: 'star' }, { yaw: Math.PI })

  expect([eyeL!.d, eyeR!.d, sparks!.d]).toEqual(['', '', ''])
})

test('Should keep big eyes from touching each other', () => {
  const left = eyeOf({ yaw: 0, grow: 1.4, wide: 1.2 }, 'eyeL')
  const right = eyeOf({ yaw: 0, grow: 1.4, wide: 1.2 })

  expect(right.left).toBeGreaterThan(left.right + 1)
})

test('Should only glint while the eyes are open', () => {
  expect(sparksOf({})).not.toBe('')
  expect(sparksOf({ open: 0 })).toBe('')
  expect(sparksOf({ arc: 1 })).toBe('')
  expect(sparksOf({ glint: 0 })).toBe('')
})

test('Should shrink the glint along with the body', () => {
  expect(sparksOf({ puff: 0.05 })).toBe('')
})

test('Should bear eyes and bodies of no size', () => {
  for (const eyes of CATALOG.eyes) {
    for (const pose of [{ wide: 0 }, { grow: 0 }, { puff: 0 }, { open: 0 }]) {
      expect(JSON.stringify(frameOf({ eyes }, pose))).not.toMatch(/NaN|null/)
    }
  }
})

test('Should ink the eyes for the finish', () => {
  expect(inkOf('glass')).toBe('currentColor')
  expect(inkOf('line')).toBe('#3b6cff')
  expect(inkOf('gloss')).not.toBe('#3b6cff')
})
