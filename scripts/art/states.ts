import { routineOf } from '../../src/film/loops.ts'
import type { Pose } from '../../src/motion/pose.ts'
import type { State } from '../../src/motion/states.ts'
import type { BotijoOptions } from '../../src/options.ts'
import { filmOf, livingMarkup } from '../../src/record-string.ts'
import { tag } from '../../src/render/nodes.ts'
import { stillMarkup } from '../../src/still.ts'

/** One bot for each state. */
export const CAST: Readonly<Record<State, BotijoOptions>> = {
  idle: { shape: 'circle', color: 'mint', eyes: 'pill' },
  listening: { shape: 'clover', color: 'peach', eyes: 'oval' },
  thinking: { shape: 'hexagon', color: 'tangerine', eyes: 'pill' },
  reading: { shape: 'pill', color: 'leaf', eyes: 'oval' },
  searching: { shape: 'diamond', color: 'honey', eyes: 'oval' },
  working: { shape: 'squircle', color: 'cobalt', eyes: 'pill' },
  writing: { shape: 'cat', color: 'rose', eyes: 'oval' },
  speaking: { shape: 'pebble', color: 'lilac', eyes: 'oval' },
  waiting: { shape: 'drop', color: 'sky', eyes: 'tall' },
  confused: { shape: 'bunny', color: 'lime', eyes: 'oval' },
  success: { shape: 'flower', color: 'bubblegum' },
  error: { shape: 'cat', color: 'grape' },
  warning: { shape: 'hexagon', color: 'grape', eyes: 'big' },
  sleeping: { shape: 'cloud', color: 'teal' },
  offline: { shape: 'egg', color: 'sky', eyes: 'pill' },
  happy: { shape: 'star', color: 'honey' },
  excited: { shape: 'circle', color: 'cherry' },
  laughing: { shape: 'pebble', color: 'honey' },
  love: { shape: 'heart', color: 'rose' },
  shy: { shape: 'egg', color: 'peach', eyes: 'pill' },
  sad: { shape: 'ghost', color: 'lilac', eyes: 'big' },
  scared: { shape: 'ghost', color: 'sky', eyes: 'dot' },
  surprised: { shape: 'bunny', color: 'milk', eyes: 'dot' },
  angry: { shape: 'triangle', color: 'tangerine', eyes: 'oval' },
  dizzy: { shape: 'bear', color: 'lime' },
}

/** A bit smaller than usual, so that they do not leave the picture. */
const FIT: Readonly<Partial<Record<State, Partial<Pose>>>> = {
  searching: { puff: 0.93 },
  confused: { puff: 0.94 },
  excited: { puff: 0.92 },
}

const MARGIN = 4
const SIZE = 100 + MARGIN * 2
const WIDTH = 160

export const stateArt = (state: State): string => {
  const { state: spec, seconds } = routineOf({ state, ...CAST[state] })
  const role = { ...spec, pose: { ...spec.pose, ...FIT[state] } }
  const options = { name: state, state: role, size: WIDTH, ...CAST[state] }
  const film = filmOf(options, { state: role, seconds })

  return tag(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: `${-MARGIN} ${-MARGIN} ${SIZE} ${SIZE}`,
      width: WIDTH,
      height: WIDTH,
    },
    livingMarkup(film, stillMarkup(options)),
  )
}
