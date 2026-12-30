import { vi } from 'vitest'
import type { CustomShape } from '../src/core/define-shape.ts'
import { blob, clamp } from '../src/core/geometry.ts'
import { unit } from '../src/core/hash.ts'
import type { Part } from '../src/core/sculpt.ts'
import { fringeOf, tuftsOf } from '../src/engine/fringe.ts'
import { lookOf } from '../src/look.ts'
import type { Pose } from '../src/motion/pose.ts'
import type { BotijoOptions } from '../src/options.ts'
import { gazeOf } from '../src/render/eyes.ts'
import type { Moment } from '../src/render/frame.ts'
import { paintFrame } from '../src/render/frame.ts'
import type { Frame } from '../src/render/nodes.ts'
import { INTACT, stillPose } from '../src/still.ts'

type Listener = (event: { matches: boolean }) => void

export interface FakeScreen {
  readonly show: (visible: boolean) => void
  readonly preferStillness: (still: boolean) => void
  readonly observed: () => number
}

export type Spot = readonly [x: number, y: number]

/**
 * Stands in for the parts of a browser that jsdom lacks: visibility and
 * motion preferences. Time only moves through `frames`.
 */
export const fakeScreen = (): FakeScreen => {
  const targets = new Set<Element>()
  const listeners = new Set<Listener>()
  const media = {
    matches: false,
    addEventListener: (_: string, listener: Listener) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) => {
      listeners.delete(listener)
    },
  }
  let notify: IntersectionObserverCallback | undefined

  class FakeObserver {
    constructor(callback: IntersectionObserverCallback) {
      notify = callback
    }

    observe = (target: Element) => targets.add(target)
    unobserve = (target: Element) => targets.delete(target)
    disconnect = () => targets.clear()
  }

  vi.useFakeTimers({
    toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
  })
  vi.stubGlobal('IntersectionObserver', FakeObserver)
  vi.stubGlobal('matchMedia', () => media)

  return {
    observed: () => targets.size,
    show: (visible) => {
      const entries = [...targets].map((target) => {
        const boundingClientRect = target.getBoundingClientRect()

        return { target, isIntersecting: visible, boundingClientRect }
      })

      notify?.(
        entries as unknown as IntersectionObserverEntry[],
        {} as IntersectionObserver,
      )
    },
    preferStillness: (still) => {
      media.matches = still

      for (const listener of listeners) listener({ matches: still })
    },
  }
}

export const frames = (count: number): void => {
  for (let frame = 0; frame < count; frame++) vi.advanceTimersToNextFrame()
}

export const createSvg = (): SVGSVGElement => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')

  document.body.append(svg)

  return svg
}

export const numbersOf = (text: string): number[] => {
  return (text.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
}

/** Points of a path that only has absolute commands. */
export const spotsOf = (path: string): Spot[] => {
  const numbers = numbersOf(path)

  return Array.from({ length: numbers.length / 2 }, (_, index) => {
    return [numbers[index * 2]!, numbers[index * 2 + 1]!]
  })
}

export const boxOf = (spots: readonly Spot[]) => {
  const xs = spots.map(([x]) => x)
  const ys = spots.map(([, y]) => y)
  const left = Math.min(...xs)
  const right = Math.max(...xs)
  const top = Math.min(...ys)
  const bottom = Math.max(...ys)

  return {
    left,
    right,
    top,
    bottom,
    width: right - left,
    height: bottom - top,
    x: (left + right) / 2,
    y: (top + bottom) / 2,
  }
}

/** How far inside of an outline a point is. Below zero, it is outside. */
export const depthOf = (outline: readonly Spot[], [x, y]: Spot): number => {
  let inside = false
  let nearest = Infinity

  for (const [index, [fromX, fromY]] of outline.entries()) {
    const [toX, toY] = outline[(index + 1) % outline.length]!
    const [width, height] = [toX - fromX, toY - fromY]
    const along = (x - fromX) * width + (y - fromY) * height
    const step = clamp(along / (width ** 2 + height ** 2 || 1), 0, 1)
    const away = Math.hypot(fromX + step * width - x, fromY + step * height - y)

    nearest = Math.min(nearest, away)

    if (fromY > y === toY > y) continue
    if (x < fromX + (width * (y - fromY)) / height) inside = !inside
  }

  return inside ? nearest : -nearest
}

/** Up to eight balls and necks thrown anywhere. The same ones every time. */
export const randomShape = (seed: number): CustomShape => {
  const spread = seed % 4 ? 50 : 400
  const pickOne = (key: string, low: number, high: number): number => {
    return low + unit(String(seed), key) * (high - low)
  }
  const ballAt = (key: string) => {
    return [
      pickOne(`${key} x`, -spread, spread),
      pickOne(`${key} y`, -spread, spread),
      pickOne(`${key} radius`, 1, 40),
    ] as const
  }
  const count = Math.ceil(pickOne('count', 0, 8))
  const parts = Array.from({ length: count }, (_, index): Part => {
    const start = ballAt(`start ${index}`)

    return index % 5 ? start : [...start, ...ballAt(`end ${index}`)]
  })

  return { parts, softness: pickOne('softness', 0, 14) }
}

/** The frame of a bot in a pose of its own. */
export const frameOf = (
  options: BotijoOptions,
  pose: Partial<Pose> = {},
  moment: Partial<Moment> = {},
): Frame => {
  const look = lookOf(options, 'id')
  const { rig, glyph } = look
  const posed = { ...stillPose(look), ...pose }

  return paintFrame(
    { ...rig, grow: (edge) => fringeOf(undefined, edge, tuftsOf(rig)).frame },
    posed,
    {
      gaze: gazeOf(rig.traits.eyes, posed, 0, glyph),
      glyph,
      time: 0,
      dent: INTACT,
      gleam: 0,
      lag: [0, 0],
      ...moment,
    },
    blob,
  )
}
