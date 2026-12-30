import { crochetMarkup } from './crochet.ts'
import { decalMarkup, stickerMarkup } from './decals.ts'
import { defsMarkup } from './defs.ts'
import { FINISHES } from './finishes.ts'
import { COAT } from './fur.ts'
import { fuzzMarkup } from './fuzz.ts'
import { lightsMarkup } from './lights.ts'
import type { Attrs, Frame } from './nodes.ts'
import { live, tag } from './nodes.ts'
import { outlineMarkup } from './outline.ts'
import type { Rig } from './rig.ts'

export const OUTLINE = 5
const ROOM_FOR_SHADOW = 'translate(6 1) scale(.88)'
const GLEAM_PATH = 'M-40 -10H-6L-36 110H-70Z'
const KEEP = '<feMerge><feMergeNode/></feMerge>'
/** How much each layer of hair is turned from the one below. */
const LAYER_TURN = 256
/** A small bot has less hair, but thicker, or it would look shaved. */
const SMALL_HAIR = 2.3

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
  return rig.grain
    ? stickerMarkup(frame, 'lights', `${rig.id}-m`)
    : lightsMarkup(rig, frame)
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

/** The hair of each patch, which goes where the patch goes. */
const hairOf = ({ id, small }: Rig): string[] => {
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

const shineMarkup = (frame: Frame, hair: string, attrs?: Attrs): string => {
  return live(frame, 'shine', 'g', { 'stroke-opacity': 0.4, ...attrs }, hair)
}

const plushMarkup = (rig: Rig, frame: Frame): string => {
  const { id, grain } = rig
  const patches = hairOf(rig).map((hair, index) => {
    const key = `coat${index}`

    return grain
      ? stickerMarkup(frame, key, `${id}-m${index}`)
      : live(frame, key, 'g', {}, hair)
  })
  const coat = patches.join('')

  return grain ? coat : shineMarkup(frame, coat)
}

const threadsMarkup = (rig: Rig, frame: Frame): string => {
  if (rig.finish === 'plush') return plushMarkup(rig, frame)

  const texture = rig.finish === 'crochet' ? crochetMarkup : fuzzMarkup

  return live(frame, 'texture', 'g', {}, texture(rig))
}

/**
 * The dye, the texture and on top of it what makes the body look round. A
 * mask only hides: what sticks out of it would still take the pointer.
 */
const fabricMarkup = (rig: Rig, frame: Frame): string => {
  const { id } = rig
  const fabric = live(frame, 'fabric', 'rect', {})

  return live(
    frame,
    'hide',
    'g',
    { mask: `url(#${id}-c)`, fill: 'none', 'pointer-events': 'none' },
    [
      tag('g', { fill: `url(#${id}-b)`, 'pointer-events': 'auto' }, fabric),
      live(frame, 'pelt', 'g', {}, threadsMarkup(rig, frame)),
      frame.light
        ? live(frame, 'light', 'g', { fill: `url(#${id}-l)` }, fabric)
        : '',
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

  // It changes nothing, but only what goes through a filter is kept.
  const filter = tag('filter', { id: `${id}-i` }, KEEP)

  if (finish !== 'plush') return filter + round

  const patches = hairOf(rig).map((hair, index) => {
    const coat = shineMarkup(frame, hair, { filter: `url(#${id}-i)` })

    return decalMarkup(`${id}-m${index}`, coat)
  })

  return filter + round + patches.join('')
}

/** Draws a frame from scratch. A light that is not in it is not drawn. */
export const sceneMarkup = (rig: Rig, frame: Frame): string => {
  const defs =
    defsMarkup(rig, frame) + (rig.grain ? decalsMarkup(rig, frame) : '')
  const bot = live(
    frame,
    'bot',
    'g',
    {},
    bodyMarkup(rig, frame) + eyesMarkup(rig, frame),
  )

  if (!rig.shadow) return defs + bot

  const shadow = live(frame, 'shadow', 'ellipse', {
    ry: 4.4,
    fill: `url(#${rig.id}-d)`,
  })

  return defs + tag('g', { transform: ROOM_FOR_SHADOW }, shadow + bot)
}
