import { isOption } from '../option-names.ts'
import type { BotijoOptions } from '../options.ts'

/** A signal, whatever library it comes from. */
export interface SignalLike<Value> {
  readonly value: Value
  readonly peek: () => Value
}

/** Every option, as it is or in a signal. */
export type Signalish<Options> = {
  [Key in keyof Options]: Options[Key] | SignalLike<Options[Key]>
}

type Values = Record<string, unknown>

/** Anything that may turn out to be a signal. */
type Maybe = Partial<SignalLike<unknown>> | undefined

/**
 * Tells the options of a bot from whatever else goes to its `<svg>`. The ones
 * in a signal are read here, while the bot renders, so it follows them.
 */
export const splitProps = <Props extends Signalish<BotijoOptions>>(
  props: Props,
): readonly [
  options: BotijoOptions,
  rest: Omit<Props, keyof BotijoOptions>,
] => {
  const options: Values = {}
  const rest: Values = {}

  for (const [key, value] of Object.entries(props as Record<string, Maybe>)) {
    if (isOption(key)) options[key] = value?.peek ? value.value : value
    else rest[key] = value
  }

  return [options, rest as Omit<Props, keyof BotijoOptions>]
}
