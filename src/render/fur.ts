import { TAU, clamp, lerp } from '../core/geometry.ts'
import type { Point } from '../core/types.ts'
import type { Pose } from '../motion/pose.ts'
import type { Attrs } from './nodes.ts'
import { tag } from './nodes.ts'
import type { Rig } from './rig.ts'

/** What grows on a point of an edge that goes at an angle, in tenths. */
export type Tuft = (angle: number) => string

/** Turns a point around the one where a tuft grows, and rounds it. */
export const turned = ([x, y]: Point, angle: number): Point => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]

  return [Math.round(x * cos - y * sin), Math.round(x * sin + y * cos)]
}

/** How far the longest hairs stick out of a body, and how far they swing. */
export const FLUFF = 4.8
export const SWING = 2

/** Hairs that grow together on every point of the edge, short and long. */
export const TUFT =
  'M-2.7 2-2.9-1.8-2.1 .3-1.9-2-1.5-.1-1.6-1.4-.9 .6-.3-1.6-.3 0 0-1.5 .3 .4 .7-1.4 .9 .6 .9-1.6 1.5 .3 1.4-2.2 2.1-.2 2.4-2 2.7 2'
export const WISP =
  'M-4 2-4.6-3.7-3.5 .3-4.1-4.5-3 .2-2.7-3.7-2.5 .1-2.6-3.2-2-.1-2.4-3.6-1.5 0-.7-3.6-1 .5-1.3-4.3-.5 0-.2-3.8 0 .4-.1-4.4 .5 .6 .2-4 1-.1 .4-3.6 1.5-.3 1.8-3 2 0 3.1-3.4 2.5-.3 1.9-4.2 3-.2 4.1-3.4 3.5 .4 4.3-4.7 4 2'

/** The same hair for an edge that moves, turned to go along with it. */
const combed = (path: string, scale = 1): Tuft => {
  return (angle) => {
    let [atX, atY] = [0, 0]
    const spots = path.match(/-?[\d.]+/g)!.map((value) => +value * scale * 10)
    const moves = spots.flatMap((value, index) => {
      if (index % 2) return []

      const [x, y] = turned([value, spots[index + 1]!], angle)
      const move = [x - atX, y - atY]

      atX = x
      atY = y

      return move
    })

    return `m${moves.join(' ')}`.replaceAll(' -', '-')
  }
}

/** How much larger the hair of the edge is on a small bot, to be seen. */
export const LARGER = 1.7

const FUR = {
  fringe: /* @__PURE__ */ combed(TUFT),
  wisp: /* @__PURE__ */ combed(WISP),
}
const SMALL_FUR = { fringe: /* @__PURE__ */ combed(TUFT, LARGER) }

/** What grows on the edge of a plush. Only long hair swings loose. */
export const furOf = (small: boolean): Readonly<Record<string, Tuft>> => {
  return small ? SMALL_FUR : FUR
}

/** Fabric is cut in steps, so it does not change with every breath. */
const CUT = 10

const rangeOf = (places: readonly number[]): Point => {
  const room = FLUFF + SWING + 1

  return [
    Math.floor((Math.min(...places) - room) / CUT) * CUT,
    Math.ceil((Math.max(...places) + room) / CUT) * CUT,
  ]
}

/** The fabric a body is cut from. Whatever is left over is drawn for nothing. */
export const fabricOf = (edge: readonly Point[]): Attrs => {
  const [left, right] = rangeOf(edge.map(([x]) => x))
  const [top, bottom] = rangeOf(edge.map(([, y]) => y))

  return { x: left, y: top, width: right - left, height: bottom - top }
}

/** How much of the way of the face the edge goes along with it. */
export const GRIP = 0.32

/** Hair that is drawn over and over, each time turned a bit more. */
interface Patch {
  /** The hair is drawn larger than it is, so no number needs decimals. */
  readonly scale: number
  /** How wide a hair is before that. Thin ones are far quicker to draw. */
  readonly thick: number
  /** How much of the way of the face it goes along with it. */
  readonly grip: number
  readonly layers: number
}

/**
 * The same hair three times, smaller and smaller. What is in front goes along
 * with the face more than what is near the edge, as on a ball that turns.
 */
export const COAT: readonly Patch[] = [
  { scale: 0.2, thick: 1.75, grip: GRIP, layers: 4 },
  { scale: 0.174, thick: 1.943, grip: 0.72, layers: 3 },
  { scale: 0.076, thick: 3.616, grip: 0.95, layers: 1 },
]

/** How far a coat can slide before it leaves part of the body bald. */
const SLIDE = 22

/** How far the face goes over the body as it turns. */
export const slideOf = ({ yaw, pitch }: Pose, room: number): Point => {
  return [
    clamp(Math.sin(yaw) * room, -SLIDE, SLIDE),
    clamp(-Math.sin(pitch) * room, -SLIDE, SLIDE),
  ]
}

const MESS = 0.4

/**
 * The same edge with its points at like distances, so that hair grows all
 * around it, but not in rows. They run along the edge towards `shift`, as they
 * would on a ball that turns. They are measured on the resting body: when it
 * is squashed, every tuft stays where it was.
 */
export const evenly = (
  edge: readonly Point[],
  radii: readonly number[],
  [right, down]: Point,
  mess: number = MESS,
): Point[] => {
  const count = radii.length
  const angle = Math.cos(TAU / count)
  const lengths = radii.map((radius, ray) => {
    const next = radii[(ray + 1) % count]!

    return Math.sqrt(radius ** 2 + next ** 2 - 2 * radius * next * angle)
  })
  const whole = lengths.reduce((sum, length) => sum + length)
  let ray = 0
  let start = 0

  return radii.map((_, tuft): Point => {
    const part = (tuft + 0.5 + mess * Math.sin(tuft ** 2)) / count
    const way = part * TAU
    const along = part * whole + down * Math.cos(way) - right * Math.sin(way)

    while (along < start) start -= lengths.at(--ray % count)!
    while (along > start + lengths.at(ray % count)!) {
      start += lengths.at(ray++ % count)!
    }

    const [x, y] = edge.at(ray % count)!
    const [toX, toY] = edge.at((ray + 1) % count)!
    const amount = (along - start) / lengths.at(ray % count)!

    return [lerp(x, toX, amount), lerp(y, toY, amount)]
  })
}

/** Moves every point of an edge outwards. They go around clockwise. */
export const shifted = (
  edge: readonly Point[],
  amountAt: (index: number) => number,
): Point[] => {
  return edge.map(([x, y], index): Point => {
    const [fromX, fromY] = edge.at(index - 1)!
    const [toX, toY] = edge[(index + 1) % edge.length]!
    const length = Math.hypot(toX - fromX, toY - fromY) || 1
    const amount = amountAt(index) / length

    return [x + (toY - fromY) * amount, y - (toX - fromX) * amount]
  })
}

const LARGEST = 2 ** 31 - 1
/** Found by trying many: with these, the coat covers a body most evenly. */
const SEED = 79
const STEP = 4.587
const TUFTS = 100
const FEW_TUFTS = 48
const HAIRS = 4
const REACH = 270

/** A fresh sequence for each pattern, the same on the server and in a tab. */
export const randomBetween = (seed: number) => {
  return (from: number, to: number): number => {
    seed = (seed * 16807) % LARGEST

    return lerp(from, to, seed / LARGEST)
  }
}

export const step = (angle: number, length: number): Point => {
  return [
    Math.round(Math.cos(angle) * length),
    Math.round(Math.sin(angle) * length),
  ]
}

/**
 * Tufts that lie away from the middle, longer and neater the farther they are.
 * Each one is a single line that goes out to the tip of a hair and back for
 * the next.
 */
const comb = (tufts: number): string => {
  const any = randomBetween(SEED)
  let path = ''

  for (let tuft = 0; tuft < tufts; tuft++) {
    const out = Math.sqrt((tuft + any(0, 1)) / tufts)
    const angle = tuft * STEP
    const mess = lerp(1.8, 0.3, out)
    const way = angle + any(-mess, mess)

    path += `M${step(angle, out * REACH).join(' ')}l`

    for (let hair = 0; hair < HAIRS; hair++) {
      const bend = (hair - 1.5) * 0.12 + any(-0.24, 0.24)
      const [x, y] = step(way + bend, lerp(43, 66, out) * any(0.6, 1.2))
      const [nextX, nextY] = step(way + TAU / 4, any(2, 6))

      path += `${[x, y, nextX - x, nextY - y].join(' ')} `
    }
  }

  return path.replaceAll(/ (?=[-M]|$)/g, '')
}

let coat = ''
let smallCoat = ''

/** Every bot wears the same coat, so it is only combed once. */
export const coatOf = (small: boolean): string => {
  return small ? (smallCoat ||= comb(FEW_TUFTS)) : (coat ||= comb(TUFTS))
}

/** How much each layer of hair is turned from the one below. */
const LAYER_TURN = 256
/** A small bot has less hair, but thicker, or it would look shaved. */
const SMALL_HAIR = 2.3

/** The hair of each patch, which goes where the patch goes. */
export const hairOf = ({ id, small }: Rig): string[] => {
  let layer = 0

  return COAT.map(({ scale, thick, layers }) => {
    const count = small ? Math.ceil(layers / 2) : layers
    const hair = Array.from({ length: count }, () => {
      const turn = (layer++ * LAYER_TURN) % 360

      return tag('use', { href: `#${id}-h`, transform: `rotate(${turn})` })
    })

    return tag(
      'g',
      {
        transform: `scale(${scale})`,
        'stroke-width': small ? thick * SMALL_HAIR : thick,
      },
      hair.join(''),
    )
  })
}
