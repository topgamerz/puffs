import type { Mold } from '../core/mold.ts'
import type { Traits } from '../core/traits.ts'
import type { Point } from '../core/types.ts'
import type { Pin } from './badge.ts'
import type { Finish } from './finishes.ts'
import type { Frame } from './nodes.ts'
import type { Tones } from './tones.ts'

export interface Figure extends Mold {
  /** Gap between the eyes. `1` is the average bot. */
  readonly gap: number
}

/** Everything about a bot that stays the same while it moves. */
export interface Rig {
  readonly id: string
  readonly figure: Figure
  readonly traits: Traits
  readonly tones: Tones
  readonly finish: Finish
  readonly badge?: Pin
  readonly shadow: boolean
  readonly small: boolean
  /** Nobody will patch it, so its outline can be written only once. */
  readonly still?: boolean
  /** It is a frame of a film, which has to say the same as the others. */
  readonly film?: boolean
  /** How far stitches can be from their place before anybody can tell. */
  readonly slack?: number
  /** Draws an edge with all that grows on it, for a bot that moves. */
  readonly grow?: (edge: readonly Point[]) => Frame
  /** If there is one, what is slow to draw is drawn apart, and blurs smaller. */
  readonly grain?: number | undefined
}
