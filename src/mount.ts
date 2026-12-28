import type { BotijoElement } from './engine/animate.ts'
import { animateBotijo } from './engine/animate.ts'
import type { BotijoOptions } from './options.ts'
import type { Attrs } from './render/nodes.ts'
import { svgAttrs } from './render/svg.ts'

export interface MountedBotijo {
  /** The `<svg>` that was added to the page. */
  readonly element: BotijoElement
  /** Change any option. The bot animates its way to the new look. */
  readonly update: (options: BotijoOptions) => void
  /** Perform a one-off gesture on top of the current state. */
  readonly play: BotijoElement['play']
  /** Look at something from now on. `null` lets go. */
  readonly lookAt: BotijoElement['lookAt']
  /** Stop animating and remove the bot from the page. */
  readonly destroy: () => void
}

const NAMESPACE = 'http://www.w3.org/2000/svg'

const hostOf = (target: Element | string): Element => {
  if (typeof target !== 'string') return target

  const host = document.querySelector(target)

  if (!host) throw new Error(`[botijo] Nothing matches "${target}".`)

  return host
}

const assign = (element: Element, attrs: Attrs): void => {
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined) element.removeAttribute(name)
    else element.setAttribute(name, String(value))
  }
}

/**
 * Adds a living bot at the end of `target`, an element or a CSS selector.
 * This is what the components of each framework do for you.
 */
export const mountBotijo = (
  target: Element | string,
  options: BotijoOptions = {},
): MountedBotijo => {
  const host = hostOf(target)
  const element = document.createElementNS(NAMESPACE, 'svg') as BotijoElement
  let current = options

  assign(element, svgAttrs(current))
  host.append(element)

  const animation = animateBotijo(element, current)

  return {
    element,
    update: (next) => {
      current = { ...current, ...next }
      assign(element, svgAttrs(current))
      animation.update(current)
    },
    play: (gesture) => element.play(gesture),
    lookAt: (sight) => element.lookAt(sight),
    destroy: () => {
      animation.stop()
      element.remove()
    },
  }
}
