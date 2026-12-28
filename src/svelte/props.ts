import type { SVGAttributes } from 'svelte/elements'
import type { BotijoElement } from '../engine/animate.ts'
import { isOption } from '../option-names.ts'
import type { BotijoOptions } from '../options.ts'
import type { Attrs } from '../render/nodes.ts'
import { svgAttrs } from '../render/svg.ts'

type SvgProps = Omit<
  SVGAttributes<SVGSVGElement>,
  keyof BotijoOptions | 'children'
>

type Attachment = (svg: SVGSVGElement) => void | (() => void)

/** Every bot option, plus any attribute, event or attachment of an `<svg>`. */
export interface BotijoProps extends BotijoOptions, SvgProps {
  [attachment: symbol]: Attachment | false | null | undefined
}

/** What `bind:this` on a `<Botijo>` gives you. */
export interface BotijoExports {
  /** The bot's `<svg>`. */
  readonly element: BotijoElement | undefined
  /** Perform a one-off gesture on top of the current state. */
  readonly play: BotijoElement['play']
  /** Look at something from now on. `null` lets go. */
  readonly lookAt: BotijoElement['lookAt']
}

type Key = keyof BotijoProps

const isOwn = (key: Key): boolean => isOption(String(key))

const isPlain = (value: unknown): value is object => {
  return (value as object | null | undefined)?.constructor === Object
}

/** Copies whatever `$state` may have wrapped in a proxy, at any depth. */
const unwrap = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(unwrap)
  if (!isPlain(value)) return value

  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [key, unwrap(inner)]),
  )
}

/** Reads the values it returns and no other, so nothing else is tracked. */
const pick = (props: BotijoProps, isWanted: (key: Key) => boolean) => {
  const keys = (Reflect.ownKeys(props) as Key[]).filter(isWanted)

  return Object.fromEntries(keys.map((key) => [key, props[key]]))
}

export const optionsOf = (props: BotijoProps): BotijoOptions => {
  return unwrap(pick(props, isOwn)) as BotijoOptions
}

export const attrsOf = (props: BotijoProps): Attrs => {
  const { size, label = props['aria-label'] } = props

  return {
    ...svgAttrs({ size, label: label ?? undefined }),
    ...pick(props, (key) => !isOwn(key)),
  }
}
