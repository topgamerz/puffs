import { coated } from '../core/color.ts'
import { blob, round } from '../core/geometry.ts'
import { DIRECTIONS } from '../core/sculpt.ts'
import type { Point } from '../core/types.ts'
import type { Pin } from './badge.ts'
import { swatchMarkup } from './crochet.ts'
import { FINISHES } from './finishes.ts'
import { hairOf } from './fur.ts'
import { hemOf, lintMarkup } from './fuzz.ts'
import type { Attrs, Frame } from './nodes.ts'
import { live, tag } from './nodes.ts'
import type { Rig } from './rig.ts'

/** Short reflections following the bends of the sign, in its own coordinates. */
const GLINTS: Readonly<Record<Pin['kind'], string>> = {
  dot: 'M-7-2Q-5-7-.8-7',
  question: 'M-8.8-7.1Q-6-13.3 1-13M-1.8 10.8q.4-1.1 1.6-1.4',
  exclamation: 'M-1-4.9Q-.9-11.7 1-12.1M-6 10.2q.5-1.4 1.9-1.5',
  warning: 'M-2.5-6.4Q-3.2-11.3-.7-11.7M-1.9 10q.2-1.2 1.6-1.6',
  error: 'M-10.6-7C-12-9-10-11.9-7.4-10.3M3.6-7.5l3.2-2.7',
  success: 'M-11.4-3.3Q-10-5.2-7.7-3.4M3.3-4.3Q7.7-9.3 11-9.9',
  info: 'M-3.6-11Q-3.2-13-1.4-13.6M-2.9 4Q-3-1-.6-1',
}

/** One path lets the sign and its detached dot share a single gradient. */
const cutOf = ({ outline, dot }: Pin): string => {
  const body = blob(outline)
  if (!dot) return body

  const [x, y, r] = dot
  const arc = `a${r} ${r} 0 1 0 `

  return `${body}M${round(x - r)} ${y}${arc}${2 * r} 0${arc}${-2 * r} 0Z`
}

const stop = (offset: number, color: string): string =>
  tag('stop', { offset, 'stop-color': color })

type Shape = (attrs: Attrs) => string

/** The same threads as the body, cut finer for the smaller silhouette. */
const texture = (rig: Rig, { colors }: Pin): string => {
  const { lit, dark, rim } = colors

  if (rig.finish === 'crochet') return swatchMarkup(rig, dark, rim)

  if (rig.finish === 'fuzz') return lintMarkup(rig, dark, rim)

  return tag(
    'g',
    {
      transform: 'scale(.33)',
      fill: 'none',
      stroke: coated(lit, '#ffffff', 0.35),
      'stroke-opacity': 0.48,
    },
    hairOf(rig).join(''),
  )
}

/** What sticks out of a sign made of fabric: hair, loops or loose fluff. */
const hemMarkup = (
  { id, finish, small }: Rig,
  { colors, outline, dot }: Pin,
  shape: Shape,
): string => {
  if (finish === 'fuzz') {
    const [x, y, radius] = dot ?? [0, 0, 0]
    const spot = DIRECTIONS.map(([across, down]): Point => {
      return [x + across * radius, y + down * radius]
    })

    return tag('path', {
      d: hemOf(outline, small) + hemOf(spot, small),
      transform: 'scale(.1)',
      fill: 'none',
      stroke: `url(#${id}-tone)`,
      'stroke-linecap': 'round',
      'stroke-width': small ? 3.2 : 2,
      'stroke-opacity': 0.8,
    })
  }

  const isKnit = finish === 'crochet'

  return shape({
    fill: 'none',
    stroke: colors.base,
    'stroke-linecap': 'round',
    'stroke-dasharray': isKnit ? '.64 1.25' : '.15 .53 .14 .12 .08 .5',
    'stroke-width': isKnit ? 1.24 : 1.84,
    opacity: 0.85,
  })
}

const surfaceMarkup = (rig: Rig, pin: Pin, frame: Frame): string => {
  const { id, finish } = rig
  const { color, colors, borderWidth, gap } = pin
  const { polish, fabric } = FINISHES[finish]
  const { lit, base, deep, dark, rim } = colors
  const cut = `${id}-pin`
  const shade = `${id}-tone`
  const path = tag('path', { id: cut, d: cutOf(pin) })
  const shape: Shape = (attrs) => tag('use', { href: `#${cut}`, ...attrs })

  if (gap) {
    // Cut around the actual strokes, including the space inside an outlined sign.
    const mask = tag(
      'mask',
      { id: `${id}-gap` },
      tag('rect', { x: -100, y: -100, width: 300, height: 300, fill: '#fff' }) +
        live(frame, 'badge', 'use', {
          href: `#${cut}`,
          fill: '#000',
          stroke: '#000',
          'stroke-width': borderWidth + 2 * gap,
        }),
    )

    return (
      tag('defs', {}, path + mask) +
      shape(
        borderWidth
          ? { fill: 'none', stroke: color, 'stroke-width': borderWidth }
          : { fill: color },
      )
    )
  }

  const glass = finish === 'glass'
  const cast = rig.small
    ? ''
    : tag(
        'filter',
        {
          id: `${id}-cast`,
          filterUnits: 'userSpaceOnUse',
          x: -24,
          y: -24,
          width: 48,
          height: 48,
        },
        tag('feGaussianBlur', { stdDeviation: 1.05 }),
      )

  const shadow = shape({
    fill: '#280f3b',
    transform: 'translate(-.6 1.55)',
    opacity: glass ? 0.15 : 0.28,
    filter: rig.small ? undefined : `url(#${id}-cast)`,
  })
  const dye = tag(
    'radialGradient',
    { id: shade, cx: 0.25, cy: 0.12, r: 0.91 },
    stop(0, lit) + stop(0.47, base) + stop(0.84, deep) + stop(1, dark),
  )
  const clip = tag('clipPath', { id: `${id}-edge` }, shape({}))
  const edge = fabric ? hemMarkup(rig, pin, shape) : ''
  const paint = shape({ fill: `url(#${shade})`, opacity: glass ? 0.68 : 1 })
  const lip = shape({
    transform: 'translate(.42 .95)',
    fill: 'none',
    stroke: coated(rim, '#ffffff', 0.57),
    'stroke-width': 1.5,
    opacity: glass ? 0.87 : finish === 'fuzz' ? 0.12 : fabric ? 0.28 : 0.55,
  })
  const gleam = polish
    ? tag('path', {
        d: GLINTS[pin.kind],
        fill: 'none',
        stroke: '#fff',
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round',
        'stroke-width': 1.56,
        opacity: polish * 0.88,
      })
    : ''
  return (
    tag('defs', {}, path + dye + clip + cast) +
    shadow +
    edge +
    paint +
    tag(
      'g',
      { 'clip-path': `url(#${id}-edge)` },
      (fabric ? texture(rig, pin) : '') + lip + gleam,
    )
  )
}

/** Only the position and opacity change while the bot moves. */
export const badgeMarkup = (rig: Rig, pin: Pin, frame: Frame): string =>
  live(
    frame,
    'badge',
    'g',
    { 'pointer-events': 'none' },
    surfaceMarkup(rig, pin, frame),
  )
