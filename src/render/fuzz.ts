import { TAU, lerp } from '../core/geometry.ts'
import type { Point } from '../core/types.ts'
import type { Tuft } from './fur.ts'
import { randomBetween, shifted, step, turned } from './fur.ts'
import type { Attrs, Frame } from './nodes.ts'
import { live, tag } from './nodes.ts'
import type { Rig } from './rig.ts'

type Any = ReturnType<typeof randomBetween>

/** Fluff is drawn in tenths, so that no number needs decimals. */
const TENTH = 0.1
/** On a small bot it is larger, or nobody would see it. */
const LARGE = 0.17

const CURL = 0.8

/** A fine fibre that curls on its way out. */
const fibreOf = (
  any: Any,
  root: Point,
  way: number,
  length: number,
): string => {
  const bend = step(way + any(-CURL, CURL), length * 0.58)

  return `M${root.join(' ')}q${[...bend, ...step(way, length)].join(' ')}`
}

/** How far the fibres of a patch are from its middle, at most. */
const REACH = 165
/** Nobody would tell so many apart on a small bot: it has half of them. */
const FIBRES = 200

const tangle = (count: number): string => {
  const any = randomBetween(3)

  return Array.from({ length: count }, (_, index) => {
    const root = step(index, Math.sqrt(any(0, 1)) * REACH)

    return fibreOf(any, root, any(0, TAU), any(14, 34))
  })
    .join('')
    .replaceAll(' -', '-')
}

let patch = ''
let smallPatch = ''

/** Every bot is covered with the same patch, so it is only tangled once. */
const patchOf = (small: boolean): string => {
  return small
    ? (smallPatch ||= tangle(FIBRES / 2))
    : (patch ||= tangle(FIBRES))
}

/** Loose fibres that stand on end on an edge. Only a few of them are long. */
const looseFluff = (count: number, longest: number): Tuft => {
  return (angle) => {
    const any = randomBetween(11)
    let [atX, atY] = [0, 0]

    return Array.from({ length: count }, (_, index) => {
      const side = ((index + any(0, 1)) * 2) / count - 1
      // Both sides grow deeper, or they would stick out where the edge bends.
      const depth = any(1, 12) + side ** 2 * 8
      const way = any(-0.9, 0.9) - TAU / 4 + angle
      // Long enough to come out, or nobody would see it.
      const length = lerp(depth * 0.5 + 8, longest, any(0, 1) ** 2)
      const [x, y] = turned([side * 30, depth], angle)
      const bend = step(way + any(-CURL, CURL), length * 0.58)
      const tip = step(way, length)
      const path = `m${x - atX} ${y - atY}q${[...bend, ...tip].join(' ')}`

      atX = x + tip[0]
      atY = y + tip[1]

      return path
    })
      .join('')
      .replaceAll(' -', '-')
  }
}

const FLUFF = { fringe: /* @__PURE__ */ looseFluff(48, 52) }
const THIN_FLUFF = { fringe: /* @__PURE__ */ looseFluff(24, 52) }
const SMALL_FLUFF = { fringe: /* @__PURE__ */ looseFluff(12, 40) }
/** Where nobody can tell what is this far, half of the fibres are enough. */
const BLURRY = 0.25

/** What grows on the edge of a fluffy body. */
export const fluffOf = (
  small: boolean,
  slack = 0,
): Readonly<{ fringe: Tuft }> => {
  return small ? SMALL_FLUFF : slack > BLURRY ? THIN_FLUFF : FLUFF
}

export const fluffStroke = (small: boolean): Attrs => {
  return {
    transform: `scale(${TENTH})`,
    fill: 'none',
    stroke: '#fff',
    'stroke-linecap': 'round',
    'stroke-width': small ? 5 : 1.9,
    'stroke-opacity': 0.75,
  }
}

/** The side of a square of felt. Its patches join those of the next one. */
const TILE = 22
const AROUND = [-TILE / TENTH, 0, TILE / TENTH]

/**
 * Dark fibres under others in the light, which leave no skin in sight. Only a
 * square of it is drawn, or so many would take far too long.
 */
const feltPaint = ({ id }: Rig, frame: Frame): string => {
  const patches = AROUND.flatMap((x) => {
    return AROUND.map((y) => tag('use', { href: `#${id}-h`, x, y }))
  })

  return tag(
    'pattern',
    {
      id: `${id}-v`,
      patternUnits: 'userSpaceOnUse',
      x: TILE / -2,
      y: TILE / -2,
      width: TILE,
      height: TILE,
    },
    live(
      frame,
      'shade',
      'g',
      { 'stroke-width': 5.5, 'stroke-opacity': 0.15 },
      tag(
        'g',
        { id: `${id}-u`, transform: `scale(${TENTH})` },
        patches.join(''),
      ),
    ) +
      live(
        frame,
        'shine',
        'g',
        { 'stroke-width': 3.6, 'stroke-opacity': 0.28 },
        // Turned, it still joins on all sides, but no fibre covers another.
        tag('use', { href: `#${id}-u`, transform: 'rotate(90)' }),
      ),
  )
}

export const fuzzPaints = (rig: Rig, frame: Frame): string => {
  const { id, small } = rig
  const fibres = tag('path', {
    id: `${id}-h`,
    d: patchOf(small),
    fill: 'none',
  })

  return fibres + (small ? '' : feltPaint(rig, frame))
}

/** The body is a bit smaller, so that with its fluff it is as large as others. */
export const TRIM = 1.4
/** Its edge is a bit uneven, so no two tufts grow quite the same way. */
const MESS = 0.3

export const fuzzEdge = (edge: readonly Point[]): Point[] => {
  return shifted(edge, (index) => MESS * Math.sin(index ** 2 * 1.7) - TRIM)
}

/** Patches of fluff that go around a body together. */
interface Ring {
  readonly patches: number
  /** How many there are on a small bot, where each one is larger. */
  readonly few: number
  /** How far from the middle of the body they are. */
  readonly far: number
  /** How much of the way of the face they go along with it. */
  readonly grip: number
}

/**
 * From near the edge to the front, which moves the most, as on a ball that
 * turns. Found by trying many: these leave no bald spot, however it turns.
 */
export const RINGS: readonly Ring[] = [
  { patches: 11, few: 5, far: 41, grip: 0.34 },
  { patches: 6, few: 3, far: 23, grip: 0.58 },
  { patches: 3, few: 1, far: 15, grip: 0.87 },
]
/** How much flatter fluff looks at the edge, as on the side of a ball. */
const FLAT = 0.15

/** Patches all around, each one turned so that no two look the same. */
const ringOf = (
  { id }: Rig,
  count: number,
  far: number,
  size: number,
  first = 0,
): string => {
  const flat = (size * (1 - FLAT * (far / RINGS[0]!.far) ** 2)).toFixed(3)

  return Array.from({ length: count }, (_, index) => {
    const around = Math.round((index / count) * 360 + first * 57)

    return tag('use', {
      href: `#${id}-h`,
      transform: `rotate(${around}) translate(${far}) scale(${flat} ${size}) rotate(${(first + index) * 115})`,
    })
  }).join('')
}

/** The patches of each ring, which goes where that part of the body goes. */
export const patchesOf = (rig: Rig): string[] => {
  let first = 0

  return RINGS.map(({ patches, few, far }) => {
    const count = rig.small ? few : patches
    const ring = ringOf(rig, count, far, rig.small ? LARGE : TENTH, first)

    first += count

    return ring
  })
}

/** The same fluff on a sign, only finer: fibres in the light over dark ones. */
export const lintMarkup = (rig: Rig, dark: string, rim: string): string => {
  const { id, small } = rig
  const lint = ringOf(rig, 6, 11, 0.06) + ringOf(rig, 3, 5, 0.06, 6)

  if (small) {
    return tag(
      'g',
      { stroke: rim, 'stroke-width': 4, 'stroke-opacity': 0.42 },
      lint,
    )
  }

  return (
    tag(
      'g',
      { stroke: dark, 'stroke-width': 6, 'stroke-opacity': 0.16 },
      tag('g', { id: `${id}-x` }, lint),
    ) +
    tag('use', {
      href: `#${id}-x`,
      transform: 'rotate(75)',
      stroke: rim,
      'stroke-width': 2.8,
      'stroke-opacity': 0.55,
    })
  )
}

/** How many fibres grow along each unit of the edge of a sign. */
const DENSE = 2.2
const SPARSE = 0.8

/** Short fibres all along the edge of a sign, which goes around clockwise. */
export const hemOf = (edge: readonly Point[], small = false): string => {
  const any = randomBetween(5)
  let path = ''
  let growing = 0

  for (const [index, [x, y]] of edge.entries()) {
    const [toX, toY] = edge[(index + 1) % edge.length]!
    const [right, down] = [toX - x, toY - y]

    growing += Math.hypot(right, down) * (small ? SPARSE : DENSE)

    for (; growing >= 1; growing--) {
      const along = any(0, 1)
      const root: Point = [
        Math.round((x + right * along) / TENTH),
        Math.round((y + down * along) / TENTH),
      ]

      const way = Math.atan2(-right, down) + any(-1, 1)

      path += fibreOf(any, root, way, lerp(6, 24, any(0, 1) ** 2))
    }
  }

  return path.replaceAll(' -', '-')
}

/** Fine fibres that catch the light. */
export const fuzzMarkup = (
  { small }: Rig,
  frame: Frame,
  patches: string,
): string => {
  const light = small
    ? { 'stroke-width': 4.6, 'stroke-opacity': 0.4 }
    : { 'stroke-width': 1.9, 'stroke-opacity': 0.6 }

  return live(frame, 'shine', 'g', light, patches)
}

/** How far a body can be from its middle, however the felt slides. */
const FAR = 68

/** What is under those fibres. */
export const feltOf = ({ id }: Rig): string => {
  return tag('rect', {
    x: -FAR,
    y: -FAR,
    width: FAR * 2,
    height: FAR * 2,
    fill: `url(#${id}-v)`,
  })
}
