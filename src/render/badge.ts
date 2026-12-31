import { coated } from '../core/color.ts'
import type { Color } from '../core/colors.ts'
import { TAU, clamp, round } from '../core/geometry.ts'
import type { Ball } from '../core/sculpt.ts'
import { DIRECTIONS, RAYS } from '../core/sculpt.ts'
import type { Point } from '../core/types.ts'
import type { Gaze, Outline } from './eyes.ts'
import type { Finish } from './finishes.ts'
import { FINISHES } from './finishes.ts'
import type { Tones } from './tones.ts'
import { tonesOf } from './tones.ts'

/** The corner of the silhouette to pin a notification to. */
export type BadgeCorner =
  | 'top-right'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-left'

export const CORNERS: Readonly<Record<BadgeCorner, Point>> = {
  'top-right': [1, -1],
  'bottom-right': [1, 1],
  'bottom-left': [-1, 1],
  'top-left': [-1, -1],
}

/** A dot or a sign. `none` hides a state's own badge. */
export type Badge =
  | 'none'
  | 'dot'
  | 'question'
  | 'exclamation'
  | 'warning'
  | 'error'
  | 'success'
  | 'info'

interface Sign {
  readonly color: Color
  /** Midpoint curves around the sign itself, in the badge's local space. */
  readonly outline: Outline
  /** Detached stop of a question mark, exclamation point or lowercase i. */
  readonly dot?: Ball
}

export const BADGES: Readonly<Record<Exclude<Badge, 'none'>, Sign>> = {
  dot: {
    color: 'cherry',
    outline: /* @__PURE__ */ DIRECTIONS.map(([x, y]): Point => [
      10 * x,
      10 * y,
    ]),
  },
  question: {
    color: 'cobalt',
    outline: [
      [-5, -3],
      [-9, -2],
      [-11.5, -4],
      [-11.5, -7.5],
      [-10, -11.5],
      [-6.5, -14],
      [-2.5, -16],
      [1.5, -16],
      [6, -15.5],
      [9.5, -13],
      [11.5, -10],
      [12.5, -6],
      [11.5, -1.5],
      [9, 1],
      [5, 4],
      [2.5, 6],
      [-1.5, 5.5],
      [-3.5, 2.5],
      [-3, -1],
      [0.5, -3],
      [3, -5.5],
      [2.5, -8],
      [-2, -8],
      [-3, -5.5],
    ],
    dot: [0.2, 11.6, 4.5],
  },
  exclamation: {
    color: 'grape',
    outline: [
      [-4, -3.5],
      [-4, -9.5],
      [-3, -14],
      [1, -16],
      [6.5, -15],
      [9, -12],
      [7.5, -6.5],
      [5.5, -1],
      [2.5, 4],
      [-1.5, 4.5],
      [-4, 3],
    ],
    dot: [-3.6, 11, 4.7],
  },
  warning: {
    color: 'honey',
    // Short arcs around the top keep the control points close to the ink
    // when that end of the sign has to fit between an eye and the edge.
    outline: [
      [-4, -3.5],
      [-4.5, -7],
      [-5, -10],
      [-5, -12],
      [-4, -13.5],
      [-1.5, -15],
      [1, -15],
      [3.5, -14],
      [5, -12.5],
      [5.5, -11],
      [5, -8.5],
      [4.5, -5],
      [3.5, 2.5],
      [0.5, 4.5],
      [-3.5, 3],
    ],
    dot: [0.1, 10.5, 4.2],
  },
  error: {
    color: 'cherry',
    outline: [
      [-13.5, 8],
      [-10.5, 3],
      [-7, 0],
      [-10.5, -3],
      [-13.5, -8],
      [-12.25, -12.25],
      [-8, -13.5],
      [-3, -10.5],
      [0, -7],
      [3, -10.5],
      [8, -13.5],
      [12.25, -12.25],
      [13.5, -8],
      [10.5, -3],
      [7, 0],
      [10.5, 3],
      [13.5, 8],
      [12.25, 12.25],
      [8, 13.5],
      [3, 10.5],
      [0, 7],
      [-3, 10.5],
      [-8, 13.5],
      [-12.25, 12.25],
    ],
  },
  success: {
    color: 'leaf',
    outline: [
      [-8.5, 10],
      [-12, 3.5],
      [-14.5, -3],
      [-13.5, -6.5],
      [-9, -8],
      [-3.5, -3],
      [-4, -2],
      [3.5, -8.5],
      [8.5, -12.5],
      [13, -13.5],
      [16, -9],
      [13, -4.5],
      [8.5, 1],
      [4.5, 6],
      [-0.5, 12],
      [-5, 13],
    ],
  },
  info: {
    color: 'sky',
    outline: [
      [-5.5, 10],
      [-5, 2.5],
      [-5, -2],
      [0, -4],
      [4.5, -2],
      [5, 3],
      [6, 10.5],
      [5, 14.5],
      [0, 16.5],
      [-5, 14],
    ],
    dot: [-0.7, -10.8, 5.1],
  },
}

export interface BadgeFace {
  readonly kind: Exclude<Badge, 'none'>
  readonly corner: BadgeCorner
  /** Encloses both the main outline and any detached dot. */
  readonly radius: number
  /** Chosen dye before light and shading. */
  readonly color: string
  readonly colors: Tones
  /** The main shape of the sign, drawn like the body. */
  readonly outline: Outline
  /** Space to cut out of a flat or outlined body around the badge. */
  readonly gap: number
  /** Width of the outline for the line finish. Zero for a filled badge. */
  readonly borderWidth: number
}

type Edge = readonly [x: number, y: number, reach: number]

export interface Pin extends BadgeFace {
  readonly edges: readonly Edge[]
  readonly dot: Ball | undefined
}

const furthest = (points: Outline, x: number, y: number): number => {
  let result = -Infinity
  for (const [a, b] of points) result = Math.max(result, x * a + y * b)
  return result
}

/**
 * The eye-facing side of the pin, bounded by tangents every 15 degrees.
 * Each normal is scaled so moving one step towards the corner adds one
 * step of clearance. These lines stay the same as the bot moves.
 */
const edgesOf = (
  { outline, dot }: Sign,
  [dx, dy]: Point,
  gap: number,
): Edge[] => {
  return Array.from({ length: 11 }, (_, i): Edge => {
    const slope = Math.tan(((i - 5) * TAU) / 24)
    const x = (dx * (1 + slope)) / 2
    const y = (dy * (1 - slope)) / 2

    const length = Math.hypot(x, y)
    const end = dot ? dot[2] * length - dot[0] * x - dot[1] * y : -Infinity
    return [x, y, Math.max(furthest(outline, -x, -y), end) + gap * length]
  })
}

export const pinOf = (
  kind: Pin['kind'],
  corner: BadgeCorner,
  color: string,
  finish: Finish,
): Pin => {
  const sign = BADGES[kind]
  const { outline, dot } = sign
  const radius = Math.max(
    ...outline.map(([x, y]) => Math.hypot(x, y)),
    dot ? Math.hypot(dot[0], dot[1]) + dot[2] : 0,
  )
  const tones = tonesOf([color, color], finish)
  // Keep enough dye in the heart of a pearl for a red dot to read as red.
  const base = finish === 'pearl' ? coated(color, tones.base, 0.45) : color
  const borderWidth = finish === 'line' ? 2.15 : 0
  return {
    kind,
    corner,
    color,
    colors: { ...tones, base, ink: base },
    outline,
    dot,
    radius,
    borderWidth,
    gap: FINISHES[finish].rim ? 0 : 1.4,
    edges: edgesOf(sign, CORNERS[corner], 1.3 + borderWidth / 2),
  }
}

/** Includes the raised edge and the little shadow where it touches the body. */
export const reachOf = (pin: Pin): number => pin.radius + 1.5

/** Fade with a body that is popping into view. */
export const badgeOpacity = (puff: number): number =>
  round(clamp(puff * 2, 0, 1))

/**
 * Average the directions of nearby points and follow that part of the
 * outline. Averaging their positions could leave a dot in the empty space
 * between two lobes. Move out just enough to clear both eyes.
 */
export const pinAt = (pin: Pin, outline: Outline, eyes: Gaze): Point => {
  const [dx, dy] = CORNERS[pin.corner]
  const x = 50 + dx * 50
  const y = 50 + dy * 50
  const margin = reachOf(pin) + 1
  let [across, down] = [0, 0]

  for (let i = 0; i < RAYS; i++) {
    const [a, b] = outline[i]!
    const weight = Math.exp(-((a - x) ** 2 + (b - y) ** 2) / 300)

    across += DIRECTIONS[i]![0] * weight
    down += DIRECTIONS[i]![1] * weight
  }

  // Sample the quadratic between the two neighbouring midpoints.
  const ray = (1 + Math.atan2(down, across) / TAU) * RAYS
  const at = Math.round(ray)
  const t = ray - at + 0.5
  const before = outline[(at - 1) % RAYS]!
  const middle = outline[at % RAYS]!
  const after = outline[(at + 1) % RAYS]!
  const edge = (axis: 0 | 1, sign: number): number => {
    const point =
      (before[axis] * (1 - t) ** 2 + after[axis] * t ** 2) / 2 +
      middle[axis] * (0.5 + t * (1 - t))

    // Keep the sign in the canvas while the body itself fits there.
    return clamp(
      point + sign * 2.5,
      Math.min(point, margin),
      Math.max(point, 100 - margin),
    )
  }
  const left = edge(0, dx)
  const top = edge(1, dy)
  let push = 0

  for (const eye of eyes) {
    // A line between the two outlines also separates their curved edges.
    let clearance = Infinity

    for (const [nx, ny, reach] of pin.edges) {
      const along = furthest(eye, nx, ny) - left * nx - top * ny
      clearance = Math.min(clearance, along + reach)
    }
    push = Math.max(push, clearance)
  }

  return [left + push * dx, top + push * dy]
}
