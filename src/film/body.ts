import { tag } from '../render/nodes.ts'
import type { Movement } from './movement.ts'
import { anchorPart, placePart } from './outline-part.ts'
import type { Part } from './part.ts'
import type { Loop } from './track.ts'

/** A copy of the outline with its colour, and the light that is clipped. */
const BODY = /<use [^>]+ (fill="[^"]+")\/>(<g clip-path=[^>]+>)(.+?)<\/g>/
const GLOW = 'cx="50" cy="50" r="50"'
const GLEAM = /<path data-b="gleam".+/

const group = ({ attrs, animations }: Part, content: string): string => {
  return tag('g', attrs, animations + content)
}

/**
 * Moves the colour of a body, its light and what clips them in one piece. On
 * their own, some browsers show the clip a frame later than the rest.
 */
export const unite = (
  scene: string,
  movement: Movement,
  loop: Loop,
): string => {
  return scene.replace(BODY, (_, fill, clip, light) => {
    const color = `<path ${fill} d="M-99-99H99V99H-99"/>`
    const inside = light
      .replace(GLOW, 'r="99"')
      .replace(GLEAM, (gleam: string) => {
        return group(anchorPart('transform', movement, loop), gleam)
      })

    return group(placePart(movement, loop), `${clip}${color}${inside}</g>`)
  })
}
