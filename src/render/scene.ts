import { badgeMarkup } from './badge-paint.ts'
import { crochetMarkup } from './crochet.ts'
import { decalMarkup, stickerMarkup } from './decals.ts'
import { defsMarkup } from './defs.ts'
import { FINISHES } from './finishes.ts'
import { hairOf } from './fur.ts'
import { feltOf, fuzzMarkup, patchesOf } from './fuzz.ts'
import { lightsMarkup } from './lights.ts'
import type { Attrs, Frame } from './nodes.ts'
import { live, tag } from './nodes.ts'
import { outlineMarkup } from './outline.ts'
import type { Rig } from './rig.ts'
import { INSET, SCALE } from './shadow.ts'

export const OUTLINE = 5
const ROOM_FOR_SHADOW = `translate(${INSET.join(' ')}) scale(${SCALE})`
const GLEAM_PATH = 'M-40 -10H-6L-36 110H-70Z'
const KEEP = '<feMerge><feMergeNode/></feMerge>'
/** The place of the felt, after all the layers of fluff. */
const FELT = 3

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

const roundMarkup = (rig: Rig, frame: Frame): string => {
  if (rig.grain) return stickerMarkup(frame, 'lights', `${rig.id}-m`)

  const lights = lightsMarkup(rig, frame)

  return frame.lights ? live(frame, 'lights', 'g', {}, lights) : lights
}

const volumeMarkup = (rig: Rig, frame: Frame): string => {
  const { id } = rig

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
      roundMarkup(rig, frame),
      frame.gleam
        ? live(frame, 'gleam', 'path', { d: GLEAM_PATH, fill: `url(#${id}-g)` })
        : '',
    ].join(''),
  )
}

const shineMarkup = (frame: Frame, hair: string, attrs?: Attrs): string => {
  return live(frame, 'shine', 'g', { 'stroke-opacity': 0.4, ...attrs }, hair)
}

/** Hair or fluff in several layers, which slide over each other. */
const coatMarkup = (rig: Rig, frame: Frame): string => {
  const { id, grain, finish } = rig
  const isFuzz = finish === 'fuzz'
  const layers = (isFuzz ? patchesOf : hairOf)(rig).map((hair, index) => {
    const key = `coat${index}`

    return grain
      ? stickerMarkup(frame, key, `${id}-m${index}`)
      : live(frame, key, 'g', {}, hair)
  })

  const coat = layers.join('')

  if (grain) return coat

  return isFuzz ? fuzzMarkup(rig, frame, coat) : shineMarkup(frame, coat)
}

const feltMarkup = (rig: Rig, frame: Frame): string => {
  if (rig.small || rig.finish !== 'fuzz') return ''

  return rig.grain
    ? stickerMarkup(frame, 'felt', `${rig.id}-m${FELT}`)
    : live(frame, 'felt', 'g', {}, feltOf(rig))
}

/**
 * The dye, the texture and on top of it what makes the body look round. A
 * mask only hides: what sticks out of it would still take the pointer.
 */
const fabricMarkup = (rig: Rig, frame: Frame): string => {
  const { id } = rig
  const fabric = live(frame, 'fabric', 'rect', {})
  const light = frame.light
    ? live(frame, 'light', 'g', { fill: `url(#${id}-l)` }, fabric)
    : ''

  if (rig.finish === 'crochet') {
    return live(
      frame,
      'hide',
      'g',
      { 'clip-path': `url(#${id}-c)`, fill: 'none' },
      [
        live(frame, 'ground', 'g', {}, fabric),
        crochetMarkup(rig, frame),
        light,
        roundMarkup(rig, frame),
      ].join(''),
    )
  }

  return live(
    frame,
    'hide',
    'g',
    { mask: `url(#${id}-c)`, fill: 'none', 'pointer-events': 'none' },
    [
      tag('g', { fill: `url(#${id}-b)`, 'pointer-events': 'auto' }, fabric),
      feltMarkup(rig, frame),
      live(frame, 'pelt', 'g', {}, coatMarkup(rig, frame)),
      light,
      roundMarkup(rig, frame),
    ].join(''),
  )
}

const polishMarkup = ({ id, finish }: Rig, frame: Frame): string => {
  const { polish } = FINISHES[finish]

  return (
    live(frame, 'streak', 'path', {
      fill: `url(#${id}-s)`,
      'fill-opacity': polish,
    }) +
    live(frame, 'spot', 'circle', {
      fill: '#fff',
      'fill-opacity': polish * 0.7,
    })
  )
}

const bodyMarkup = (rig: Rig, frame: Frame): string => {
  const { rim, polish, fabric } = FINISHES[rig.finish]

  if (fabric) return fabricMarkup(rig, frame)

  return [
    skinMarkup(rig, frame),
    rim ? volumeMarkup(rig, frame) : '',
    polish ? polishMarkup(rig, frame) : '',
  ].join('')
}

/** Where the eyes sink into a fabric, it gets darker around them. */
const sunkMarkup = (
  { id, small, still }: Rig,
  frame: Frame,
  eyes: string,
): string => {
  const hollow = live(
    frame,
    'shade',
    'g',
    {
      'fill-opacity': 0,
      'stroke-width': small ? 2 : 3.6,
      opacity: small ? 0.2 : 0.45,
      filter: small ? undefined : `url(#${id}-f)`,
    },
    still ? tag('use', { href: `#${id}-y` }) : eyes,
  )

  return hollow + (still ? tag('g', { id: `${id}-y` }, eyes) : eyes)
}

const eyesMarkup = (rig: Rig, frame: Frame): string => {
  const { fabric, polish } = FINISHES[rig.finish]
  const eyes = live(frame, 'eyeL', 'path', {}) + live(frame, 'eyeR', 'path', {})
  const sparks =
    fabric || polish
      ? live(frame, 'sparks', 'path', { fill: '#fff', 'fill-opacity': 0.95 })
      : ''

  return (fabric ? sunkMarkup(rig, frame, eyes) : eyes) + sparks
}

/** What takes longest to draw in a body. */
const decalsMarkup = (rig: Rig, frame: Frame): string => {
  const { id, finish, grain } = rig
  const lights = FINISHES[finish].rim
    ? decalMarkup(`${id}-m`, lightsMarkup(rig, frame))
    : ''
  const round = tag('g', { transform: `scale(${grain})` }, lights)

  if (!FINISHES[finish].fabric) return round

  // They change nothing, but only what goes through a filter is kept.
  const filter = tag(
    'filter',
    { id: `${id}-i`, 'color-interpolation-filters': 'sRGB' },
    KEEP,
  )

  if (finish === 'crochet') return filter + round

  const snug = tag(
    'filter',
    {
      id: `${id}-n`,
      x: 0,
      y: 0,
      width: '100%',
      height: '100%',
      'color-interpolation-filters': 'sRGB',
    },
    KEEP,
  )
  const coats =
    finish === 'fuzz'
      ? [
          ...patchesOf(rig).map((fluff) => fuzzMarkup(rig, frame, fluff)),
          feltOf(rig),
        ]
      : hairOf(rig).map((hair) => shineMarkup(frame, hair))
  const layers = coats.map((coat, index) => {
    return decalMarkup(
      `${id}-m${index}`,
      tag('g', { filter: `url(#${id}-n)` }, coat),
    )
  })

  return filter + snug + round + layers.join('')
}

/** Draws a frame from scratch. A light that is not in it is not drawn. */
export const sceneMarkup = (rig: Rig, frame: Frame): string => {
  const defs =
    defsMarkup(rig, frame) + (rig.grain ? decalsMarkup(rig, frame) : '')
  const badge = rig.badge ? badgeMarkup(rig, rig.badge, frame) : ''
  const skin = bodyMarkup(rig, frame)
  const body = rig.badge?.gap
    ? tag('g', { mask: `url(#${rig.id}-gap)` }, skin)
    : skin
  const bot = live(frame, 'bot', 'g', {}, body + eyesMarkup(rig, frame) + badge)

  if (!rig.shadow) return defs + bot

  const shadow = live(frame, 'shadow', 'ellipse', {
    fill: `url(#${rig.id}-d)`,
  })

  return defs + tag('g', { transform: ROOM_FOR_SHADOW }, shadow + bot)
}
