import { direct } from '../../src/engine/puppet.ts'
import { calmMarkup } from '../../src/film/calm.ts'
import { filmMarkup } from '../../src/film/markup.ts'
import type { Cue } from '../../src/film/record.ts'
import { record } from '../../src/film/record.ts'
import type { BotijoOptions } from '../../src/options.ts'
import { tag } from '../../src/render/nodes.ts'
import { stillMarkup } from '../../src/still.ts'

/** Gabarito Black, 1000 units per em. The dots and the o's are bots. */
const LETTERS: readonly (readonly [x: number, outline: string])[] = [
  [
    0,
    'M332 14Q270 14 223 -17Q176 -48 149.5 -106Q123 -164 123 -245Q123 -333 148.5 -390.5Q174 -448 220.5 -476Q267 -504 330 -504Q395 -504 446.5 -470.5Q498 -437 527.5 -378.5Q557 -320 557 -245Q557 -171 528 -112Q499 -53 448.5 -19.5Q398 14 332 14ZM43 0L43 -681L224 -681L224 -336L215 -336L215 -145L224 -145L177 0ZM295 -163Q327 -163 350 -186.5Q373 -210 373 -245Q373 -280 350 -304Q327 -328 295 -328Q263 -328 239 -304Q215 -280 215 -245Q215 -210 239 -186.5Q263 -163 295 -163Z',
  ],
  [
    1100.7,
    'M291 8Q197 8 144 -34.5Q91 -77 91 -177L91 -484L88 -490L126 -613L272 -613L272 -235Q272 -196 289 -181Q306 -166 335 -166Q349 -166 362.5 -169Q376 -172 385 -175L385 -5Q364 2 341.5 5Q319 8 291 8ZM14 -323L14 -490L385 -490L385 -323Z',
  ],
  [1506.7, 'M226 0L44 0L44 -490L226 -490Z'],
  [
    1756.7,
    'M52 196Q25 196 7 192Q-11 188 -16 186L-16 33Q-10 34 -3.5 35Q3 36 16 36Q33 36 43 22Q53 8 53 -17L53 -490L234 -490L234 31Q234 74 215.5 111.5Q197 149 157 172.5Q117 196 52 196Z',
  ],
]

type Look = Pick<BotijoOptions, 'shape' | 'color' | 'eyes'>

interface Place {
  readonly name: string
  readonly x: number
  readonly y: number
  readonly size: number
  readonly looks: readonly Look[]
  /** Seconds before it turns into something else for the first time. */
  readonly waits: number
}

const PLACES: readonly Place[] = [
  {
    name: 'bo',
    x: 492.6,
    y: -602.5,
    size: 687.5,
    waits: 1.6,
    looks: [
      { shape: 'circle', color: 'honey', eyes: 'pill' },
      { shape: 'flower', color: 'bubblegum', eyes: 'dot' },
      { shape: 'cat', color: 'tangerine', eyes: 'oval' },
    ],
  },
  {
    name: 'ti',
    x: 1494.7,
    y: -790,
    size: 290,
    waits: 0,
    looks: [{ shape: 'circle', color: 'cherry', eyes: 'dot' }],
  },
  {
    name: 'j',
    x: 1744.7,
    y: -790,
    size: 290,
    waits: 0,
    looks: [{ shape: 'circle', color: 'mint', eyes: 'dot' }],
  },
  {
    name: 'o',
    x: 1956.3,
    y: -602.5,
    size: 687.5,
    waits: 3,
    looks: [
      { shape: 'circle', color: 'cobalt', eyes: 'pill' },
      { shape: 'hexagon', color: 'lime', eyes: 'oval' },
      { shape: 'cloud', color: 'lilac', eyes: 'big' },
    ],
  },
]

const SECONDS = 9
const EVERY = 2.8
const WIDTH = 760

export const VIEW_BOX = [10, -870, 2630, 1100] as const

const frameOf = ({ x, y, size }: Place, drawing: string): string => {
  return tag(
    'svg',
    {
      x,
      y,
      width: size,
      height: size,
      viewBox: '0 0 100 100',
      overflow: 'visible',
    },
    drawing,
  )
}

const movingMarkup = (place: Place): string => {
  const { name, looks, waits } = place
  const options = { name, ...looks[0] }
  const cues = looks.map((_, turn): Cue => {
    const look = looks[(turn + 1) % looks.length]

    return {
      at: waits + turn * EVERY,
      run: (puppet) => direct(puppet, { ...options, ...look }),
    }
  })
  const film = record({
    id: name,
    options,
    seconds: SECONDS,
    cues: looks.length > 1 ? cues : [],
  })

  return frameOf(place, filmMarkup(film))
}

const stillPlace = (place: Place): string => {
  return frameOf(place, stillMarkup({ name: place.name, ...place.looks[0] }))
}

const lettersMarkup = (ink: string): string => {
  return LETTERS.map(([x, outline]) => {
    return tag('path', { fill: ink, transform: `translate(${x})`, d: outline })
  }).join('')
}

/** The wordmark as a drawing to put inside of another one. */
export const stillWordmark = (ink: string): string => {
  return lettersMarkup(ink) + PLACES.map(stillPlace).join('')
}

/** The wordmark, with letters in `ink` and four living bots. */
export const wordmarkArt = (ink: string): string => {
  const [, , width, height] = VIEW_BOX

  return tag(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: VIEW_BOX.join(' '),
      width: WIDTH,
      height: Math.round((WIDTH * height) / width),
    },
    lettersMarkup(ink) +
      calmMarkup(
        'bots',
        PLACES.map(movingMarkup).join(''),
        PLACES.map(stillPlace).join(''),
      ),
  )
}
