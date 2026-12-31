import type { Color, Eyes, Finish, Shape, StateSpec } from 'botijo'
import { defineGesture, defineState } from 'botijo'

type Look = readonly [shape: Shape, color: Color, eyes: Eyes]

export interface Place {
  readonly place: string
  readonly label: string
  readonly looks: readonly Look[]
  readonly finish: Finish
  /** Shuffle brings the other finishes into view even when motion is off. */
  readonly alternate?: Finish
  readonly state?: StateSpec
  readonly wave?: number
  readonly on?: string
  readonly delay?: number
  readonly idle?: readonly [shape: Shape, delay: number]
}

/** What a letter does when it changes. */
export const WIGGLE = defineGesture({
  seconds: 1.19,
  kick: { ripple: 9 },
  track: { tilt: [0, 15, 0, -14, 0, 11, 0, -8, 0, 5, 0, -2, 0, 0, 0] },
})

export const FIRST: readonly Place[] = [
  {
    place: 'perch',
    label: 'the botijo on the b',
    finish: 'line',
    alternate: 'glass',
    on: '.type-b',
    delay: 120,
    state: defineState({ every: [WIGGLE, 8.7] }),
    looks: [
      ['star', 'lilac', 'oval'],
      ['cat', 'cobalt', 'dot'],
      ['clover', 'mint', 'pill'],
      ['flower', 'honey', 'dot'],
    ],
  },
  {
    place: 'first-o',
    label: 'the first o',
    finish: 'gloss',
    idle: ['flower', 7200],
    looks: [
      ['circle', 'honey', 'pill'],
      ['flower', 'bubblegum', 'oval'],
      ['squircle', 'sky', 'block'],
      ['cat', 'tangerine', 'oval'],
      ['clover', 'leaf', 'big'],
      ['heart', 'rose', 'tall'],
    ],
  },
  {
    place: 'cap',
    label: 'the botijo on the t',
    finish: 'glass',
    alternate: 'line',
    wave: 1,
    on: '.type-t',
    looks: [
      ['ghost', 'sky', 'pill'],
      ['star', 'mint', 'dot'],
      ['circle', 'bubblegum', 'tall'],
    ],
  },
  {
    place: 'kitten',
    label: 'the botijo under the star',
    finish: 'flat',
    alternate: 'pearl',
    wave: 2,
    on: '.type-b',
    looks: [
      ['cat', 'tangerine', 'dot'],
      ['clover', 'rose', 'pill'],
      ['bear', 'grape', 'oval'],
    ],
  },
  {
    place: 'sprout',
    label: 'the botijo on the first o',
    finish: 'matte',
    alternate: 'crochet',
    wave: 3,
    on: '.first-o',
    looks: [
      ['clover', 'lime', 'pill'],
      ['circle', 'peach', 'big'],
      ['flower', 'lilac', 'block'],
    ],
  },
]

export const LAST: readonly Place[] = [
  {
    place: 'dot-i',
    label: 'the dot on the i',
    finish: 'crochet',
    alternate: 'matte',
    on: '.type-i',
    delay: 170,
    state: defineState({ every: ['hop', 6.8] }),
    looks: [
      ['circle', 'cherry', 'oval'],
      ['squircle', 'lime', 'block'],
      ['circle', 'honey', 'dot'],
      ['heart', 'rose', 'pill'],
    ],
  },
  {
    place: 'dot-j',
    label: 'the dot on the j',
    finish: 'fuzz',
    on: '.type-j',
    delay: 235,
    state: defineState({ every: ['wink', 7.2] }),
    looks: [
      ['squircle', 'mint', 'pill'],
      ['circle', 'tangerine', 'dot'],
      ['flower', 'rose', 'oval'],
      ['circle', 'sky', 'tall'],
    ],
  },
  {
    place: 'last-o',
    label: 'the last o',
    finish: 'plush',
    delay: 65,
    idle: ['squircle', 14500],
    looks: [
      ['circle', 'cobalt', 'pill'],
      ['squircle', 'grape', 'oval'],
      ['bear', 'peach', 'dot'],
      ['flower', 'lilac', 'tall'],
      ['pebble', 'teal', 'big'],
      ['ghost', 'grape', 'block'],
    ],
  },
  {
    place: 'bud',
    label: 'the botijo on the last o',
    finish: 'pearl',
    alternate: 'flat',
    on: '.last-o',
    delay: 200,
    state: defineState({ every: ['nod', 5.7] }),
    looks: [
      ['flower', 'bubblegum', 'dot'],
      ['star', 'honey', 'pill'],
      ['cat', 'grape', 'oval'],
      ['bear', 'lime', 'dot'],
    ],
  },
  {
    place: 'peach',
    label: 'the botijo next to the flower',
    finish: 'gloss',
    wave: 2,
    on: '.last-o',
    looks: [
      ['circle', 'peach', 'big'],
      ['bear', 'sky', 'tall'],
      ['squircle', 'lime', 'dot'],
    ],
  },
  {
    place: 'sweet',
    label: 'the botijo above the dots',
    finish: 'flat',
    wave: 4,
    on: '.dot-j',
    looks: [
      ['heart', 'rose', 'pill'],
      ['clover', 'cobalt', 'dot'],
      ['bear', 'lilac', 'oval'],
    ],
  },
]
