import type { Color } from './core/colors.ts'
import type { Shape } from './core/shapes.ts'
import type { Eyes } from './core/traits.ts'
import { WEIGHTS } from './core/traits.ts'
import type { Gesture } from './motion/gestures.ts'
import { GESTURES } from './motion/gestures.ts'
import type { State } from './motion/states.ts'
import { STATES } from './motion/states.ts'
import type { Badge, BadgeCorner } from './render/badge.ts'
import { BADGES, CORNERS } from './render/badge.ts'
import type { Finish } from './render/finishes.ts'
import { FINISHES } from './render/finishes.ts'

export interface Catalog {
  readonly state: readonly State[]
  readonly gesture: readonly Gesture[]
  readonly shape: readonly Shape[]
  readonly color: readonly Color[]
  readonly eyes: readonly Eyes[]
  readonly finish: readonly Finish[]
  readonly badge: readonly Badge[]
  readonly badgeCorner: readonly BadgeCorner[]
}

const keysOf = <Key extends string>(
  table: Readonly<Record<Key, unknown>>,
): readonly Key[] => {
  return Object.keys(table) as Key[]
}

const listAll = (): Catalog => {
  const { shape, color, eyes } = WEIGHTS

  return {
    state: keysOf(STATES),
    gesture: keysOf(GESTURES),
    shape: keysOf(shape),
    color: keysOf(color),
    eyes: keysOf(eyes),
    finish: keysOf(FINISHES),
    badge: ['none', ...keysOf(BADGES)],
    badgeCorner: keysOf(CORNERS),
  }
}

/** Every value each option accepts. Handy to build a picker. */
export const CATALOG: Catalog = /* @__PURE__ */ listAll()
