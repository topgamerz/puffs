import type { Color, Eyes, Shape, State } from 'botijo'

export type Fan = readonly [
  shape: Shape,
  color: Color,
  eyes: Eyes,
  state?: State,
]

/**
 * Every shape and every colour, in rows. The one at the back goes first. Both
 * ends of a row are only for big screens.
 */
export const CROWD: readonly (readonly Fan[])[] = [
  [
    ['hexagon', 'cherry', 'pill'],
    ['triangle', 'grape', 'dot'],
    ['circle', 'honey', 'pill'],
    ['clover', 'leaf', 'block'],
    ['bunny', 'milk', 'oval'],
    ['drop', 'sky', 'tall'],
    ['star', 'tangerine', 'dot'],
    ['ghost', 'mint', 'big'],
    ['cat', 'rose', 'pill'],
    ['hexagon', 'honey', 'block'],
    ['egg', 'lilac', 'oval'],
    ['circle', 'leaf', 'tall'],
  ],
  [
    ['bear', 'lilac', 'oval'],
    ['cloud', 'teal', 'pill'],
    ['pill', 'tangerine', 'big'],
    ['squircle', 'cobalt', 'block'],
    ['bear', 'peach', 'oval'],
    ['pebble', 'lime', 'pill', 'sleeping'],
    ['cat', 'ink', 'dot'],
    ['heart', 'cherry', 'pill'],
    ['flower', 'bubblegum', 'tall'],
    ['diamond', 'sky', 'dot'],
    ['pebble', 'rose', 'big'],
  ],
]
