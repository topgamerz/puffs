import type { Outline } from '../render/eyes.ts'
import { FINISHES } from '../render/finishes.ts'
import type { Attrs, Frame } from '../render/nodes.ts'
import { tag } from '../render/nodes.ts'
import { sceneMarkup } from '../render/scene.ts'
import { unite } from './body.ts'
import { movementLoop } from './movement-loop.ts'
import type { Movement } from './movement.ts'
import { anchorPart, outlinePart, shapePart } from './outline-part.ts'
import type { Part } from './part.ts'
import { join } from './part.ts'
import type { Film } from './record.ts'
import type { Loop } from './track.ts'
import { writtenPart } from './written-part.ts'

type Steps = readonly Frame<Outline>[string][]

const PART = /<(\w+) data-b="(\w+)"([^>]*?)(\/?)>/g
/** Gradients that are seen on the body, and would move with it. */
const PAINTS = /(<\w+Gradient )(id="[^"]+-[brel]")/g

const movementIn = (
  key: string,
  steps: Steps,
  last: number,
): Movement | undefined => {
  const outlines = steps.map(({ d }) => d as Outline | '')

  return outlines.some((outline) => typeof outline === 'object')
    ? movementLoop(outlines, last, key === 'skin')
    : undefined
}

const partOf = (
  steps: Steps,
  movement: Movement | undefined,
  loop: Loop,
): Part => {
  const written = Object.keys(steps[0]!)
    .filter((attribute) => !movement || attribute !== 'd')
    .map((attribute) => writtenPart(steps as Attrs[], attribute, loop))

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
  const body = movementIn(
    'skin',
    frames.map(({ skin }) => skin!),
    last,
  )!

  for (const key of Object.keys(frames[0]!)) {
    const steps = frames.map((shown) => shown[key]!)

    if (steps.every(({ opacity }) => opacity === 0)) continue

    const movement = key === 'skin' ? body : movementIn(key, steps, last)

    parts.set(key, partOf(steps, movement, loop))
  }

  if (FINISHES[rig.finish].rim) parts.set('skin', shapePart(body, loop))

  const frame = Object.fromEntries(
    [...parts].map(([key, { attrs }]) => [key, attrs]),
  )
  const scene = unite(sceneMarkup({ ...rig, still: true }, frame), body, loop)
  const { attrs, animations } = anchorPart('gradientTransform', body, loop)
  const light = tag(
    'linearGradient',
    { id: `${rig.id}-t`, ...attrs },
    animations,
  )

  return (
    light + animate(scene.replaceAll(PAINTS, `$1href="#${rig.id}-t" $2`), parts)
  )
}
