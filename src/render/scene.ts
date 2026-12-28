import { defsMarkup } from './defs.ts'
import { FINISHES } from './finishes.ts'
import type { Attrs, Frame } from './nodes.ts'
import { live, tag } from './nodes.ts'
import type { Rig } from './rig.ts'

export const OUTLINE = 5
const ROOM_FOR_SHADOW = 'translate(6 1) scale(.88)'
const GLEAM_PATH = 'M-40 -10H-6L-36 110H-70Z'

const outlineMarkup = (rig: Rig, frame: Frame, attrs: Attrs): string => {
  const { id, finish, still } = rig

  return still && FINISHES[finish].rim
    ? tag('use', { href: `#${id}-p`, ...attrs })
    : live(frame, 'skin', 'path', attrs)
}

const skinMarkup = (rig: Rig, frame: Frame): string => {
  const paint = `url(#${rig.id}-b)`

  return outlineMarkup(
    rig,
    frame,
    rig.finish === 'line'
      ? { fill: 'none', stroke: paint, 'stroke-width': OUTLINE }
      : { fill: paint },
  )
}

const volumeMarkup = (rig: Rig, frame: Frame): string => {
  const { id, finish, small } = rig
  const { rim, edge } = FINISHES[finish]

  return tag(
    'g',
    { 'clip-path': `url(#${id}-c)`, fill: 'none' },
    [
      frame.light
        ? live(frame, 'light', 'circle', {
            cx: 50,
            cy: 50,
            r: 50,
            fill: `url(#${id}-l)`,
          })
        : '',
      outlineMarkup(rig, frame, {
        stroke: `url(#${id}-r)`,
        'stroke-width': small ? 11 : 17,
        'stroke-opacity': rim * (small ? 0.6 : 1),
        filter: small ? undefined : `url(#${id}-f)`,
      }),
      outlineMarkup(rig, frame, {
        stroke: `url(#${id}-e)`,
        'stroke-width': 5,
        'stroke-opacity': edge * (small ? 0.7 : 1),
        filter: small ? undefined : `url(#${id}-h)`,
      }),
      frame.gleam
        ? live(frame, 'gleam', 'path', { d: GLEAM_PATH, fill: `url(#${id}-g)` })
        : '',
    ].join(''),
  )
}

const polishMarkup = ({ id, finish }: Rig, frame: Frame): string => {
  const { polish } = FINISHES[finish]

  return (
    live(frame, 'streak', 'path', { fill: `url(#${id}-s)`, opacity: polish }) +
    live(frame, 'spot', 'circle', { fill: '#fff', opacity: polish * 0.7 })
  )
}

const eyesMarkup = ({ finish }: Rig, frame: Frame): string => {
  const sparks = FINISHES[finish].polish
    ? live(frame, 'sparks', 'path', { fill: '#fff', opacity: 0.95 })
    : ''

  return (
    live(frame, 'eyeL', 'path', {}) + live(frame, 'eyeR', 'path', {}) + sparks
  )
}

/** Draws a frame from scratch. A light that is not in it is not drawn. */
export const sceneMarkup = (rig: Rig, frame: Frame): string => {
  const { rim, polish } = FINISHES[rig.finish]
  const defs = defsMarkup(rig, frame)
  const bot = live(
    frame,
    'bot',
    'g',
    {},
    [
      skinMarkup(rig, frame),
      rim ? volumeMarkup(rig, frame) : '',
      polish ? polishMarkup(rig, frame) : '',
      eyesMarkup(rig, frame),
    ].join(''),
  )

  if (!rig.shadow) return defs + bot

  const shadow = live(frame, 'shadow', 'ellipse', {
    ry: 4.4,
    fill: `url(#${rig.id}-d)`,
  })

  return defs + tag('g', { transform: ROOM_FOR_SHADOW }, shadow + bot)
}
