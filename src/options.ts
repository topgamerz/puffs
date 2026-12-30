import type { Color } from './core/colors.ts'
import type { Mold } from './core/mold.ts'
import type { Shape } from './core/shapes.ts'
import type { Eyes } from './core/traits.ts'
import type { State, StateSpec } from './motion/states.ts'
import type { Badge, BadgeCorner } from './render/badge.ts'
import type { Finish } from './render/finishes.ts'

/** A colour name or any hex. */
export type Tint = Color | `#${string}`

/** When the bot is allowed to move. */
export type Animate = boolean | 'hover'

/** A point of the window, as in the `clientX` and `clientY` of an event. */
export interface Spot {
  readonly x: number
  readonly y: number
}

/** Something to look at. An element is watched wherever it goes. */
export type Target = Spot | Element

export interface BotijoOptions {
  /** Any string. The same name always gives the same bot. */
  name?: string
  /** What the bot is doing, or a state built with `defineState`. */
  state?: State | StateSpec
  /** Body, or one built with `defineShape`. Picked from the name by default. */
  shape?: Shape | Mold
  /**
   * A colour name, any hex, or two of them for a body that goes from one to
   * the other. Picked from the name by default.
   */
  color?: Tint | readonly [light: Tint, shade: Tint]
  /** Picked from the name by default. */
  eyes?: Eyes
  /** What the bot is made of. Default: `'gloss'`. */
  finish?: Finish
  /** A dot or sign in the body's finish. Use `'none'` to hide a state's own badge. */
  badge?: Badge
  /** Which corner the badge follows. Defaults to `'top-right'`. */
  badgeCorner?: BadgeCorner
  /** A separate colour for the badge. A palette name or a hex value. */
  badgeColor?: Tint
  /** Leaves room for a shadow under the bot. Default: `false`. */
  shadow?: boolean
  /** Width and height. Numbers are pixels. Default: `64`. */
  size?: number | string
  /** `true` moves always, `'hover'` only under the pointer. Default: `true`. */
  animate?: Animate
  /** Look at the pointer wherever it goes. Default: `false`. */
  follow?: boolean
  /**
   * Look at a point of the window or at an element, whatever the state. Pass
   * a function to have it read on every frame without re-rendering. It goes
   * before `follow`. A bot that does not move looks where its target was when
   * it was drawn. For `renderBotijo`, points are in pixels from the top left
   * corner of the drawing.
   */
  lookAt?: Target | null | (() => Target | null | undefined)
  /** Perk up on hover and give way when pressed. Default: `false`. */
  interactive?: boolean
  /**
   * Loudness from 0 to 1 that drives `speaking` and `listening`. Pass a
   * function to have it read on every frame without re-rendering.
   */
  level?: number | (() => number)
  /** Playback speed. Default: `1`. */
  speed?: number
  /** Accessible name. Without one the bot is hidden from screen readers. */
  label?: string
}
