import { crochetPaints } from './crochet.ts'
import { FINISHES } from './finishes.ts'
import { LARGER, TUFT, WISP, coatOf } from './fur.ts'
import { fluffOf, fluffStroke, fuzzPaints } from './fuzz.ts'
import type { Attrs, Frame } from './nodes.ts'
import { live, tag } from './nodes.ts'
import { outlineMarkup } from './outline.ts'
import type { Rig } from './rig.ts'

const SCREEN = 'userSpaceOnUse'

const stop = (
  frame: Frame,
  tone: string,
  offset: number,
  opacity: number,
): string => {
  return live(frame, tone, 'stop', { offset, 'stop-opacity': opacity })
}

const white = (offset: number, opacity: number): string => {
  return tag('stop', { offset, 'stop-color': '#fff', 'stop-opacity': opacity })
}

const linear = (id: string, attrs: Attrs, stops: string[]): string => {
  return tag(
    'linearGradient',
    { id, gradientUnits: SCREEN, ...attrs },
    stops.join(''),
  )
}

const radial = (id: string, attrs: Attrs, stops: string[]): string => {
  return tag(
    'radialGradient',
    { id, gradientUnits: SCREEN, ...attrs },
    stops.join(''),
  )
}

const blur = (
  id: string,
  amount: number,
  aside: number,
  above = aside,
): string => {
  return tag(
    'filter',
    {
      id,
      x: `-${aside}%`,
      y: `-${above}%`,
      width: `${100 + aside * 2}%`,
      height: `${100 + above * 2}%`,
      'color-interpolation-filters': 'sRGB',
    },
    tag('feGaussianBlur', { stdDeviation: amount }),
  )
}

const bodyPaint = ({ id, finish }: Rig, frame: Frame): string => {
  const [lit, base, deep] = FINISHES[finish].body

  return radial(`${id}-b`, { cx: 34, cy: 24, r: 72 }, [
    stop(frame, 'lit', 0, lit),
    stop(frame, 'base', 0.5, base),
    stop(frame, 'deep', 1, deep),
  ])
}

/** The way the light falls on every body. */
export const ALONG = { x1: 24, y1: 12, x2: 76, y2: 102 }

const lightPaint = ({ id }: Rig, frame: Frame): string => {
  return frame.light
    ? radial(`${id}-l`, { cx: 50, cy: 52, r: 46 }, [
        stop(frame, 'rim', 0, 0.9),
        stop(frame, 'rim', 1, 0),
      ])
    : ''
}

/** The lights of a smooth body, and what clips them. */
const edgePaints = (rig: Rig, frame: Frame): string => {
  const { id, small } = rig

  return [
    linear(`${id}-e`, ALONG, [
      stop(frame, 'rim', 0, 1),
      stop(frame, 'rim', 0.33, 0),
      stop(frame, 'glow', 0.5, 0),
      stop(frame, 'glow', 0.9, 1),
    ]),
    lightPaint(rig, frame),
    tag(
      'clipPath',
      { id: `${id}-c` },
      live(frame, 'skin', 'path', { id: `${id}-p` }),
    ),
    small ? '' : blur(`${id}-f`, 4.4, 10) + blur(`${id}-h`, 1.5, 4),
  ].join('')
}

const tuftPaint = (id: string, tuft: Attrs): string => {
  return tag(
    'marker',
    {
      id,
      orient: 'auto',
      markerUnits: SCREEN,
      overflow: 'visible',
      fill: '#fff',
    },
    tag('path', tuft),
  )
}

const wearing = (id: string): Attrs => {
  return { 'marker-mid': `url(#${id})`, 'marker-end': `url(#${id})` }
}

const TENTH = { transform: 'scale(.1)' }

/** The hair of a plush. Only what is long swings loose. */
const furMarkup = (rig: Rig, frame: Frame): string => {
  const { id, small, still } = rig

  if (still) {
    // Some programs draw no hair on a path that has no fill at all.
    const loose = { 'fill-opacity': 0, ...wearing(`${id}-w`) }

    return small
      ? ''
      : live(frame, 'wisps', 'g', loose, outlineMarkup(rig, frame, {}))
  }

  const wisp = live(frame, 'wisp', 'path', { ...TENTH, 'fill-opacity': 0.6 })

  return small
    ? ''
    : live(frame, 'wisps', 'g', {}, live(frame, 'cut', 'g', {}, wisp))
}

/** The edge of a body fades away among the fluff that grows on it. */
const softMarkup = (rig: Rig, frame: Frame): string => {
  const soft = [
    [0.8, 0.5],
    [1.6, 0.35],
    [2.6, 0.2],
  ].map(([width, opacity]) => {
    return outlineMarkup(rig, frame, {
      fill: 'none',
      stroke: '#fff',
      'stroke-width': width,
      'stroke-opacity': opacity,
      'marker-mid': 'none',
      'marker-end': 'none',
    })
  })

  return soft.join('')
}

/** What is left to see of a fabric. All of it goes along with the body. */
const cutMarkup = (rig: Rig, frame: Frame): string => {
  const { id, finish, small, still } = rig
  const isFuzz = finish === 'fuzz'
  const skin =
    live(frame, 'skin', 'path', { id: `${id}-p` }) +
    (isFuzz ? softMarkup(rig, frame) : '')

  if (still) return skin

  const hair = isFuzz
    ? fluffStroke(small)
    : { ...TENTH, 'fill-opacity': small ? 0.75 : undefined }

  return live(frame, 'cut', 'g', {}, skin + live(frame, 'fringe', 'path', hair))
}

/** Markers are the shortest way to put a tuft on every point of an edge. */
const tuftPaints = ({ id, finish, small, still }: Rig): string => {
  if (!still) return ''
  if (finish === 'fuzz') {
    return tuftPaint(`${id}-k`, {
      d: fluffOf(small).fringe(0),
      ...fluffStroke(small),
    })
  }

  // The same hair, long enough to be seen on a small bot.
  const larger = { transform: `scale(${LARGER})`, 'fill-opacity': 0.75 }

  return (
    tuftPaint(`${id}-k`, { d: TUFT, ...(small && larger) }) +
    (small ? '' : tuftPaint(`${id}-w`, { d: WISP, 'fill-opacity': 0.5 }))
  )
}

/** The cut edge and the threads of a fabric. */
const fabricPaints = (rig: Rig, frame: Frame): string => {
  const { id, small, still } = rig
  const isFuzz = rig.finish === 'fuzz'

  return [
    lightPaint(rig, frame),
    tuftPaints(rig),
    isFuzz
      ? fuzzPaints(rig, frame)
      : tag('path', { id: `${id}-h`, d: coatOf(small) }),
    live(
      frame,
      'fabric',
      'mask',
      {
        id: `${id}-c`,
        maskUnits: SCREEN,
        'mask-type': 'alpha',
        fill: '#fff',
        ...(still && wearing(`${id}-k`)),
      },
      cutMarkup(rig, frame) + (isFuzz ? '' : furMarkup(rig, frame)),
    ),
    small ? '' : blur(`${id}-f`, 1.1, 20, 100),
  ].join('')
}

const yarnPaints = (rig: Rig, frame: Frame): string => {
  const { id, small } = rig

  return [
    lightPaint(rig, frame),
    tag(
      'clipPath',
      { id: `${id}-c` },
      live(frame, 'skin', 'path', { id: `${id}-p` }),
    ),
    crochetPaints(rig, frame),
    small ? '' : blur(`${id}-f`, 1.1, 20, 100),
  ].join('')
}

const volumePaints = (rig: Rig, frame: Frame): string => {
  const shade = linear(`${rig.id}-r`, ALONG, [
    stop(frame, 'rim', 0, 0.85),
    stop(frame, 'rim', 0.36, 0),
    stop(frame, 'dark', 0.42, 0),
    stop(frame, 'dark', 0.9, 1),
  ])

  if (rig.finish === 'crochet') return shade + yarnPaints(rig, frame)

  const paints = FINISHES[rig.finish].fabric ? fabricPaints : edgePaints

  return shade + paints(rig, frame)
}

const polishPaints = ({ id }: Rig, frame: Frame): string => {
  return [
    tag(
      'linearGradient',
      { id: `${id}-s`, x1: 0.2, y1: -0.2, x2: 0.8, y2: 1.25 },
      white(0, 1) + white(1, 0.12),
    ),
    frame.gleam
      ? linear(`${id}-g`, { x1: -53.8, y1: 45, x2: -21.8, y2: 53 }, [
          white(0, 0),
          white(0.5, 1),
          white(1, 0),
        ])
      : '',
  ].join('')
}

const shadowPaint = ({ id }: Rig, frame: Frame): string => {
  return tag(
    'radialGradient',
    { id: `${id}-d` },
    [
      stop(frame, 'dark', 0, 0.8),
      stop(frame, 'dark', 0.55, 0.32),
      stop(frame, 'dark', 1, 0),
    ].join(''),
  )
}

/** Gradients, clips and filters the drawing refers to. */
export const defsMarkup = (rig: Rig, frame: Frame): string => {
  const { rim, polish } = FINISHES[rig.finish]

  return tag(
    'defs',
    {},
    [
      bodyPaint(rig, frame),
      rig.shadow ? shadowPaint(rig, frame) : '',
      rim ? volumePaints(rig, frame) : '',
      polish ? polishPaints(rig, frame) : '',
    ].join(''),
  )
}
