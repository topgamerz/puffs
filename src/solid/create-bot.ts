import { createMemo, onCleanup, untrack } from 'solid-js'
import type { Animation, BotijoElement } from '../engine/animate.ts'
import { animateBotijo } from '../engine/animate.ts'
import type { BotijoOptions } from '../options.ts'
import { stillMarkup } from '../still.ts'
import type { BotijoProps, BotijoRef } from './props.ts'
import { attributesOf, optionsOf } from './props.ts'
import { watch } from './watch.ts'

export interface Bot {
  readonly attributes: () => Record<string, unknown>
  /** The still drawing, for the server and until the bot starts to move. */
  readonly markup: () => string
  readonly start: (svg: SVGSVGElement) => void
}

const hand = (element: BotijoElement, ref: BotijoRef): void => {
  if (typeof ref === 'function') ref(element)
  if (Array.isArray(ref)) for (const one of ref) hand(element, one)
}

/**
 * Everything but the JSX. In Solid 2 a prop may still be on its way, and what
 * reads it has to wait. So nothing is read until somebody asks for it, and the
 * options and the attributes never wait for each other.
 */
export const createBot = (props: BotijoProps): Bot => {
  let svg: SVGSVGElement | undefined
  let ready: BotijoOptions | undefined
  let animation: Animation | undefined

  const options = createMemo(() => (ready = optionsOf(props)))
  const attributes = createMemo(() => attributesOf(props))

  const start = (): void => {
    if (!svg || !ready || animation) return

    animation = animateBotijo(svg, ready)
    hand(svg as BotijoElement, props.ref)
  }

  watch(options, (next) => {
    start()
    animation?.update(next)
  })

  onCleanup(() => animation?.stop())

  return {
    attributes,
    markup: () => untrack(() => stillMarkup(props)),
    start: (element) => {
      svg = element
      start()
    },
  }
}
