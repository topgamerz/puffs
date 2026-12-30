import type { Point } from './core/types.ts'
import { known } from './look.ts'
import { attentionOf } from './motion/attention.ts'
import type { BotijoOptions, Spot } from './options.ts'
import { reachOf } from './render/badge.ts'
import type { Outline } from './render/eyes.ts'
import { FLUFF, SWING } from './render/fur.ts'
import type { Frame } from './render/nodes.ts'
import { tag } from './render/nodes.ts'
import type { Rig } from './render/rig.ts'
import { OUTLINE } from './render/scene.ts'
import { DEFAULT_SIZE, svgAttrs } from './render/svg.ts'
import { viewBoxFor } from './render/view-box.ts'
import { isElement, sightOf } from './still.ts'

const NAMESPACE = 'http://www.w3.org/2000/svg'

/** The point a drawing is told to look at. It knows nothing of elements. */
export const spotWithin = (options: BotijoOptions): Spot | undefined => {
  const target = sightOf(options)

  return target && !isElement(target) ? target : undefined
}

/** A drawing knows no window, so it counts from its own top left corner. */
export const attentionWithin = (options: BotijoOptions): Point | undefined => {
  const spot = spotWithin(options)
  const side = Number(options.size) || DEFAULT_SIZE

  return spot && attentionOf(side, spot.x - side / 2, spot.y - side / 2)
}

/** A marker on a sharp corner can point sideways as well as outwards. */
const MARGINS = {
  gloss: 0,
  line: OUTLINE / 2,
  plush: FLUFF + SWING,
  crochet: 1,
  fuzz: 6,
}

const numbersIn = (value: unknown): number[] => {
  return String(value)
    .match(/-?[\d.]+/g)!
    .map(Number)
}

/** A still and a film need room for the whole body, including its badge. */
export const coordinatesOf = (
  { skin, bot, badge }: Frame<Outline>,
  rig: Rig,
): number[] => {
  const outline = skin!.d
  const coordinates =
    typeof outline === 'string'
      ? numbersIn(outline)
      : (outline as Outline).flat()
  const offset = numbersIn(bot!.transform)

  if (rig.badge) {
    const [x, y] = numbersIn(badge!.transform) as [number, number]
    const radius = reachOf(rig.badge)

    coordinates.push(x - radius, y - radius, x + radius, y + radius)
  }

  return coordinates.map((value, axis) => value + offset[axis % 2]!)
}

/** A file of its own, with room for all the coordinates of its body. */
export const svgMarkup = (
  options: BotijoOptions,
  drawing: string,
  coordinates: readonly number[],
): string => {
  const margin = MARGINS[known(options.finish, MARGINS, 'gloss')]
  const attrs = {
    ...svgAttrs(options),
    viewBox: viewBoxFor(coordinates, margin),
  }

  return tag('svg', { xmlns: NAMESPACE, ...attrs }, drawing)
}
