// @ts-ignore: Solid 1 has no such package.
import type { JSX as Solid2 } from '@solidjs/web'
// @ts-ignore: Solid 2 has no `JSX` here.
import type { JSX as Solid1 } from 'solid-js'
import type { BotijoElement } from '../engine/animate.ts'
import { isOption } from '../option-names.ts'
import type { BotijoOptions } from '../options.ts'
import { svgAttrs } from '../render/svg.ts'

/** What the installed version of Solid lacks is `any` here. */
type Existing<First, Second> = [unknown] extends [First] ? Second : First

type SvgProps = Omit<
  Existing<Solid1.IntrinsicElements['svg'], Solid2.IntrinsicElements['svg']>,
  | keyof BotijoOptions
  | 'children'
  | 'innerHTML'
  | 'innerText'
  | 'ref'
  | 'textContent'
>

/** A variable, a function, a signal setter or a list of them. */
export type BotijoRef =
  | BotijoElement
  | ((element: BotijoElement) => void)
  | readonly BotijoRef[]
  | undefined

/** Every bot option, plus any attribute or event of an `<svg>`. */
export interface BotijoProps extends BotijoOptions, SvgProps {
  /** Gives the bot's `<svg>`, with `play` and `lookAt` on it. */
  ref?: BotijoRef
}

const isAttribute = (key: string): boolean => {
  return !isOption(key) && key !== 'ref' && key !== 'children'
}

/** Reads the props that are wanted and leaves the rest alone. */
const pick = (
  props: BotijoProps,
  isWanted: (key: string) => boolean,
): Record<string, unknown> => {
  const keys = Object.keys(props).filter(isWanted) as (keyof BotijoProps)[]

  return Object.fromEntries(keys.map((key) => [key, props[key]]))
}

export const optionsOf = (props: BotijoProps): BotijoOptions => {
  return pick(props, isOption)
}

export const attributesOf = (props: BotijoProps): Record<string, unknown> => {
  const { size } = props
  const label = props.label ?? (props['aria-label'] || undefined)

  return { ...svgAttrs({ size, label }), ...pick(props, isAttribute) }
}
