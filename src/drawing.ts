import type { Point } from './core/types.ts'
import { known } from './look.ts'
import { attentionOf } from './motion/attention.ts'
import type { BotijoOptions, Spot } from './options.ts'
import { FLUFF, SWING } from './render/fur.ts'
import { tag } from './render/nodes.ts'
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
  crochet: 2.6,
  fuzz: 6.8,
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
