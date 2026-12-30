import { TAU, blob, round } from '../core/geometry.ts'
import type { Cast } from '../core/matrix.ts'
import { castOf, gapOf, moveOf } from '../core/matrix.ts'
import type { Point } from '../core/types.ts'
import type { Tuft } from '../render/fur.ts'
import { furOf } from '../render/fur.ts'
import { fluffOf } from '../render/fuzz.ts'
import type { Frame } from '../render/nodes.ts'
import type { Rig } from '../render/rig.ts'

/** In how many ways a tuft can grow. Nobody can tell two of them apart. */
const WAYS = 180

const known = /* @__PURE__ */ new Map<Tuft, string[]>()

/** The same tuft on every point of an edge, as a single line. */
const pathOf = (edge: readonly Point[], tuft: Tuft): string => {
  const ways = known.get(tuft) ?? []

  known.set(tuft, ways)

  let path = ''

  // Growing a single text takes less than joining many that are this long.
  for (const [index, [x, y]] of edge.entries()) {
    const [toX, toY] = edge[(index + 1) % edge.length]!
    const part = Math.atan2(toY - y, toX - x) / TAU
    const way = (Math.round(part * WAYS) + WAYS) % WAYS

    ways[way] ??= tuft((way / WAYS) * TAU)
    path += `M${round((x + toX) * 5)} ${round((y + toY) * 5)}${ways[way]}`
  }

  return path
}

type Tufts = Readonly<Record<string, Tuft>>

/** What grows on a body, less thick where nobody can tell it apart. */
export const tuftsOf = ({ finish, small }: Rig, slack?: number): Tufts => {
  return finish === 'fuzz' ? fluffOf(small, slack) : furOf(small)
}

/** The edge of a body, with all that grows on it. */
export interface Fringe {
  readonly tufts: Tufts
  readonly cast: Cast
  readonly frame: Frame
}

/** How far hair can be from where it grows, however large the body is. */
const SLACK = 0.15

/**
 * The edge of a body that moves. Most of the time the last one only has to go
 * along with it. A marker on each point looks the same and is much shorter to
 * write, but browsers take several times longer to put all of them in place.
 */
export const fringeOf = (
  last: Fringe | undefined,
  edge: readonly Point[],
  tufts: Tufts,
  slack = 0,
): Fringe => {
  if (last?.tufts === tufts) {
    const { transform, spots } = moveOf(last.cast, edge)
    const isNear = spots.every((spot, index) => {
      return gapOf(spot, edge[index]!) < Math.max(slack, SLACK)
    })

    if (isNear) return { ...last, frame: { ...last.frame, cut: { transform } } }
  }

  const frame: Frame = {
    cut: { transform: 'scale(1)' },
    skin: { d: blob(edge) },
  }

  for (const key in tufts) frame[key] = { d: pathOf(edge, tufts[key]!) }

  return { tufts, cast: castOf(edge), frame }
}
