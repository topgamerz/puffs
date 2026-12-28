import { createEffect, untrack } from 'solid-js'

/**
 * Hands what `read` gives to `write`, now and whenever it changes. The second
 * argument of `createEffect` is the first value in Solid 1 and the effect
 * itself in Solid 2, so passing the same function tells them apart and suits
 * both.
 */
export const watch = <Value>(
  read: () => Value,
  write: (value: Value) => void,
): void => {
  const apply = (value: unknown): void => untrack(() => write(value as Value))

  createEffect<unknown>((before) => {
    const value = read()

    if (before !== apply) return value

    apply(value)

    return apply
  }, apply)
}
