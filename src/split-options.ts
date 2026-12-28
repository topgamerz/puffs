import { isOption } from './option-names.ts'
import type { BotijoOptions } from './options.ts'

/** Tells the options of a bot from whatever else goes to its `<svg>`. */
export const splitOptions = <Props extends BotijoOptions>(
  props: Props,
): readonly [
  options: BotijoOptions,
  rest: Omit<Props, keyof BotijoOptions>,
] => {
  const entries = Object.entries(props)
  const options = entries.filter(([key]) => isOption(key))
  const rest = entries.filter(([key]) => !isOption(key))

  return [
    Object.fromEntries(options),
    Object.fromEntries(rest) as Omit<Props, keyof BotijoOptions>,
  ]
}
