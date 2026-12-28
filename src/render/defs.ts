import { FINISHES } from './finishes.ts'
import type { Attrs, Frame } from './nodes.ts'
import { live, tag } from './nodes.ts'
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

const blur = (id: string, amount: number, margin: number): string => {
  const size = `${100 + margin * 2}%`

  return tag(
    'filter',
    {
      id,
      x: `-${margin}%`,
      y: `-${margin}%`,
      width: size,
      height: size,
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

const volumePaints = ({ id }: Rig, frame: Frame): string => {
  const along = { x1: 24, y1: 12, x2: 76, y2: 102 }

  return [
    linear(`${id}-r`, along, [
      stop(frame, 'rim', 0, 0.85),
      stop(frame, 'rim', 0.36, 0),
      stop(frame, 'dark', 0.42, 0),
      stop(frame, 'dark', 0.9, 1),
    ]),
    linear(`${id}-e`, along, [
      stop(frame, 'rim', 0, 1),
      stop(frame, 'rim', 0.33, 0),
      stop(frame, 'glow', 0.5, 0),
      stop(frame, 'glow', 0.9, 1),
    ]),
    frame.light
      ? radial(`${id}-l`, { cx: 50, cy: 52, r: 46 }, [
          stop(frame, 'rim', 0, 0.9),
          stop(frame, 'rim', 1, 0),
        ])
      : '',
    tag(
      'clipPath',
      { id: `${id}-c` },
      live(frame, 'skin', 'path', { id: `${id}-p` }),
    ),
  ].join('')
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
  const { id, finish, shadow, small } = rig
  const { rim, polish } = FINISHES[finish]

  return tag(
    'defs',
    {},
    [
      bodyPaint(rig, frame),
      shadow ? shadowPaint(rig, frame) : '',
      rim ? volumePaints(rig, frame) : '',
      rim && !small ? blur(`${id}-f`, 4.4, 10) + blur(`${id}-h`, 1.5, 4) : '',
      polish ? polishPaints(rig, frame) : '',
    ].join(''),
  )
}
