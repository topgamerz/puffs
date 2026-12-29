import type { Mold } from '../core/mold.ts'
import type { Traits } from '../core/traits.ts'
import type { Finish } from './finishes.ts'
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
  readonly shadow: boolean
  readonly small: boolean
  /** Nobody will patch it, so its outline can be written only once. */
  readonly still?: boolean
  /** If there is one, what is slow to draw is drawn apart, and blurs smaller. */
  readonly grain?: number | undefined
}
