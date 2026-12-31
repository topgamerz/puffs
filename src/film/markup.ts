import type { Outline } from '../render/eyes.ts'
import { FINISHES } from '../render/finishes.ts'
import { fabricOf } from '../render/fur.ts'
import type { Attrs, Frame } from '../render/nodes.ts'
import { tag } from '../render/nodes.ts'
import { sceneMarkup } from '../render/scene.ts'
import { unite } from './body.ts'
import { movementLoop } from './movement-loop.ts'
import type { Movement } from './movement.ts'
import {
  anchorPart,
  outlinePart,
  placePart,
  shapePart,
} from './outline-part.ts'
import type { Part } from './part.ts'
import { join } from './part.ts'
import type { Film } from './record.ts'
import type { Loop } from './track.ts'
import { writtenPart } from './written-part.ts'

type Steps = readonly Frame<Outline>[string][]

/** Nobody sees where hair grows as well as they see a clean edge. */
const FUZZY = 0.5

const PART = /<(\w+) data-b="(\w+)"([^>]*?)(\/?)>/g
/** Gradients that are seen on the body, and would move with it. */
const PAINTS = /(<\w+Gradient )(id="[^"]+-[brel]")/g

const movementIn = (
  steps: Steps,
  last: number,
  rolls = false,
): Movement | undefined => {
  const outlines = steps.map(({ d }) => d as Outline | '')

  return outlines.some((outline) => typeof outline === 'object')
    ? movementLoop(outlines, last, rolls)
    : undefined
}

/** What goes around with the stitches of a knitted body. */
const STITCH = /^(strand|fibre)/

const partOf = (
  steps: Steps,
  movement: Movement | undefined,
  loop: Loop,
  isStitch: boolean,
): Part => {
  const written = Object.keys(steps[0]!)
    .filter((attribute) => !movement || attribute !== 'd')
    .map((attribute) =>
      writtenPart(steps as Attrs[], attribute, loop, isStitch),
    )

  return join(movement ? [...written, outlinePart(movement, loop)] : written)
}

/** Puts the animations where the engine would make its changes. */
const animate = (markup: string, parts: ReadonlyMap<string, Part>): string => {
  return markup.replaceAll(PART, (_, name, key, attrs, end) => {
    const { animations } = parts.get(key)!

    if (!end) return `<${name}${attrs}>${animations}`

    return `<${name}${attrs}${animations ? `>${animations}</${name}>` : '/>'}`
  })
}

/** Draws a film as SVG that plays by itself, even inside of an `<img>`. */
export const filmMarkup = ({ rig, seconds, times, frames }: Film): string => {
  const last = times.indexOf(1)
  const loop: Loop = { seconds, times: times.slice(0, last + 1) }
  const parts = new Map<string, Part>()
  const { fabric, rim } = FINISHES[rig.finish]
  const body = movementIn(
    frames.map(({ skin }) => skin!),
    last,
    // Turning a symmetrical body still turns every stitch and hair.
    !fabric,
  )!

  const anchor = anchorPart('gradientTransform', body, loop)

  if (fabric) {
    const { pelt, knit } = frames[last]!
    const still = [anchor.attrs.gradientTransform, pelt!.transform].join(' ')

    parts.set(
      'skin',
      knit ? shapePart(body, loop) : shapePart(body, loop, '', FUZZY),
    )
    if (knit) parts.set('knit', { attrs: knit as Attrs, animations: '' })
    parts.set('fabric', { attrs: fabricOf(body.shapes.flat()), animations: '' })
    // The body moves in one piece, taking the fabric along with it.
    parts.set('hide', placePart(body, loop))
    parts.set(
      'pelt',
      knit ? { attrs: { transform: still }, animations: '' } : join([]),
    )
  } else if (rim) {
    parts.set('skin', shapePart(body, loop))
  }

  for (const key of Object.keys(frames[0]!)) {
    if (parts.has(key)) continue

    const steps = frames.map((shown) => shown[key]!)

    if (steps.every((attrs) => attrs['fill-opacity'] === 0)) continue

    const movement = key === 'skin' ? body : movementIn(steps, last)

    parts.set(key, partOf(steps, movement, loop, STITCH.test(key)))
  }

  const frame = Object.fromEntries(
    [...parts].map(([key, { attrs }]) => [key, attrs]),
  )
  const scene = unite(sceneMarkup({ ...rig, still: true }, frame), body, loop)
  const light = tag(
    'linearGradient',
    { id: `${rig.id}-t`, ...anchor.attrs },
    anchor.animations,
  )

  return (
    light + animate(scene.replaceAll(PAINTS, `$1href="#${rig.id}-t" $2`), parts)
  )
}
