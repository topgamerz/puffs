import { B, J, T } from '../../site/src/lettering.ts'
import type { Color } from '../../src/core/colors.ts'
import type { Shape } from '../../src/core/shapes.ts'
import type { Eyes } from '../../src/core/traits.ts'
import type { Point } from '../../src/core/types.ts'
import { tag } from '../../src/render/nodes.ts'
import { stillMarkup } from '../../src/still.ts'

const WIDTH = 1200
const HEIGHT = 630
const INK = '#17171b'
const PAPER = '#fcfaf4'
const SCALE = 0.353

type Actor = readonly [
  shape: Shape,
  color: Color,
  eyes: Eyes,
  center: Point,
  size: number,
  angle: number,
  gaze: Point,
]

const CAST: readonly Actor[] = [
  ['circle', 'honey', 'pill', [806, 425], 660, 0, [0.1, -0.1]],
  ['circle', 'cherry', 'oval', [1625, 43], 290, -8, [0.12, 0.15]],
  ['squircle', 'mint', 'pill', [1885, 43], 300, 10, [-0.25, 0.08]],
  ['circle', 'cobalt', 'pill', [2295, 425], 660, 0, [-0.16, -0.09]],
  ['heart', 'rose', 'dot', [1222, -36], 267, -17, [0.4, 0]],
  ['bunny', 'grape', 'oval', [341, 69], 270, 8, [0.38, 0.35]],
]

const CROWD: readonly Actor[] = [
  ['clover', 'mint', 'pill', [53, 36], 257, 24, [0.63, 0.73]],
  ['ghost', 'sky', 'oval', [388, 1], 241, 163, [-0.43, -0.9]],
  ['star', 'tangerine', 'oval', [1140, 50], 302, -17, [-0.66, 0.71]],
  ['cat', 'rose', 'block', [80, 604], 309, 10, [0.68, -0.82]],
  ['flower', 'lilac', 'dot', [458, 605], 237, -8, [0.42, -0.52]],
  ['bear', 'lime', 'pill', [1150, 588], 353, -14, [-0.75, -0.58]],
]

const canvasMarkup = (
  width: number,
  height: number,
  drawing: string,
  paper = '#fff',
): string => {
  return tag(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: `0 0 ${width} ${height}`,
      width,
      height,
    },
    tag('rect', { width, height, fill: paper }) + drawing,
  )
}

const actorMarkup = ([
  shape,
  color,
  eyes,
  [x, y],
  size,
  angle,
  gaze,
]: Actor): string => {
  return tag(
    'g',
    {
      transform: `translate(${x} ${y}) rotate(${angle}) scale(${size / 100}) translate(-50 -50)`,
    },
    stillMarkup({ shape, color, eyes }, gaze),
  )
}

const lettersMarkup = (): string => {
  return [
    tag('path', { d: B, 'fill-rule': 'evenodd' }),
    tag('path', { d: T, transform: 'translate(1102 68)' }),
    tag('rect', { x: 1535, y: 191, width: 182, height: 490, rx: 12 }),
    tag('path', { d: J, transform: 'translate(1725 191)' }),
    tag('path', {
      d: 'M0 0l-41 -11M24 -34l-43 -33M65 -51l-8 -37',
      transform: 'translate(1039 -74) rotate(-7) scale(.92)',
      fill: 'none',
      stroke: INK,
      'stroke-width': 15,
      'stroke-linecap': 'round',
    }),
  ].join('')
}

/** What a link to the demo looks like when somebody shares it. */
export const cardArt = (): string => {
  const x = WIDTH / 2 - SCALE * 1280
  const wordmark = tag(
    'g',
    {
      transform: `rotate(-2 600 315) translate(${x} 181) scale(${SCALE})`,
    },
    tag('g', { fill: INK }, lettersMarkup()) + CAST.map(actorMarkup).join(''),
  )

  return canvasMarkup(
    WIDTH,
    HEIGHT,
    CROWD.map(actorMarkup).join('') + wordmark,
    PAPER,
  )
}

/** Phones cut the corners by themselves and need a solid background. */
export const iconArt = (size: number): string => {
  const margin = size * 0.04
  const side = size - margin * 2

  return canvasMarkup(
    size,
    size,
    tag(
      'svg',
      {
        x: margin,
        y: margin,
        width: side,
        height: side,
        viewBox: '0 0 100 100',
      },
      stillMarkup({ shape: 'circle', color: 'honey', eyes: 'pill' }),
    ),
  )
}
