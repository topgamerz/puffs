import type { Point } from '../core/types.ts'
import { attentionOf } from '../motion/attention.ts'
import type { Spot, Target } from '../options.ts'
import { isElement, sightOf } from '../still.ts'
import { isInvited } from './intent.ts'
import type { Puppet } from './posture.ts'
import { pointer } from './stage.ts'

/** Where the window of an element starts. Only those of iframes are moved. */
const cornerOf = ({ ownerDocument }: Element): Point => {
  const frame = ownerDocument?.defaultView?.frameElement

  if (!frame) return [0, 0]

  const { left, top } = frame.getBoundingClientRect()
  const [x, y] = cornerOf(frame)

  return [x + left, y + top]
}

/** The middle of an element, in the window of the bot. */
const middleOf = (element: Element, svg: Element): Spot | undefined => {
  const { left, top, width, height } = element.getBoundingClientRect()

  if (!(left || top || width || height)) return undefined

  const [x, y] = cornerOf(element)
  const [ownX, ownY] = cornerOf(svg)

  return { x: x - ownX + left + width / 2, y: y - ownY + top + height / 2 }
}

const attentionTo = (
  svg: Element,
  target: Target | null | undefined,
): Point | undefined => {
  const spot = target && isElement(target) ? middleOf(target, svg) : target

  if (!spot) return undefined

  const { left, top, width, height } = svg.getBoundingClientRect()

  return attentionOf(
    width,
    spot.x - left - width / 2,
    spot.y - top - height / 2,
  )
}

/** Finds out where a bot has to look. It reads the layout and never writes. */
export const watch = (puppet: Puppet): void => {
  const { svg, target, options, look } = puppet
  const isFollowing =
    options.follow && look.state.follows !== false && isInvited(puppet)

  puppet.attention =
    attentionTo(svg, target) ??
    attentionTo(svg, sightOf(options)) ??
    attentionTo(svg, isFollowing && pointer.active ? pointer : undefined)
}
