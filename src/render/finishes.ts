export type Finish =
  | 'gloss'
  | 'matte'
  | 'pearl'
  | 'glass'
  | 'flat'
  | 'line'
  | 'plush'

export interface Recipe {
  /** Opacity of the body: where the light falls, in the middle and away. */
  readonly body: readonly [lit: number, base: number, deep: number]
  /** Strength of the light and the shadow that make it look round. */
  readonly rim: number
  /** Strength of the thin light along the edge. */
  readonly edge: number
  /** Strength of the reflections. */
  readonly polish: number
}

const SOLID = [1, 1, 1] as const

export const FINISHES: Readonly<Record<Finish, Recipe>> = {
  gloss: { body: SOLID, rim: 1, edge: 1, polish: 0.85 },
  matte: { body: SOLID, rim: 0.72, edge: 0.3, polish: 0 },
  pearl: { body: SOLID, rim: 1, edge: 1, polish: 1 },
  glass: { body: [0.42, 0.26, 0.5], rim: 0.85, edge: 1, polish: 0.95 },
  flat: { body: SOLID, rim: 0, edge: 0, polish: 0 },
  line: { body: SOLID, rim: 0, edge: 0, polish: 0 },
  plush: { body: SOLID, rim: 1, edge: 0, polish: 0 },
}
