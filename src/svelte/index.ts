import type { Component } from 'svelte'
import Bot from './Botijo.svelte'
import type { BotijoExports, BotijoProps } from './props.ts'

/**
 * An animated bot. `bind:this` gives you its `play` method.
 *
 * @example
 * <Botijo name="ada" state="thinking" size={96} />
 */
export const Botijo = Bot as unknown as Component<
  BotijoProps,
  BotijoExports,
  ''
>

/** What `bind:this` on a `<Botijo>` gives you. */
export type Botijo = ReturnType<typeof Botijo>

export type { BotijoProps } from './props.ts'
export type { BotijoElement } from '../engine/animate.ts'
export type { Gesture, GestureSpec } from '../motion/gestures.ts'
export type { State, StateSpec } from '../motion/states.ts'
export type { BotijoOptions, Spot, Target } from '../options.ts'
