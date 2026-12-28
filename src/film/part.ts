import type { Attrs } from '../render/nodes.ts'

/** What a part of the drawing starts as, and what happens to it from there. */
export interface Part {
  readonly attrs: Attrs
  readonly animations: string
}

/** One part out of several things that happen to it. */
export const join = (pieces: readonly Part[]): Part => {
  return {
    attrs: Object.assign({}, ...pieces.map(({ attrs }) => attrs)) as Attrs,
    animations: pieces.map(({ animations }) => animations).join(''),
  }
}
