import { tag } from './nodes.ts'
import type { Rig } from './rig.ts'

/** The outer loop of a stitch, just beyond the edge of the body. */
export const STITCH = { d: 'M-2.4 .8C-2.4-1.3 1.2-1.7 2.4 .4Z' }

const SHADE = '#321329'
const STOPS = [
  [0, '#fff', 0.31],
  [0.54, '#fff', 0.02],
  [0.82, SHADE, 0.15],
  [1, SHADE, 0.43],
] as const

/** A soft cylinder of yarn, darker where it goes under the next loop. */
const yarn = (id: string, transform: string): string => {
  const stops = STOPS.map(([offset, color, opacity]) =>
    tag('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }),
  )

  return tag(
    'radialGradient',
    {
      id,
      gradientUnits: 'userSpaceOnUse',
      cx: 0,
      cy: 0,
      r: 1,
      gradientTransform: `${transform} scale(28 69)`,
    },
    stops.join(''),
  )
}

/** Taper the fibres as they twist around the thread. */
const fibres = (): string =>
  tag('path', {
    d: 'M7 43Q29 62 44 98Q36 63 7 43M9 31Q55 67 61 91Q59 62 9 31M19 15Q52 44 73 73Q60 44 19 15M59 40Q81 10 86-6Q84 13 59 40M69 62Q108 1 100-18Q115-3 69 62M82 58Q114 17 114-4Q118 14 82 58',
    fill: SHADE,
    opacity: 0.18,
  }) +
  tag('path', {
    d: 'M5 44Q41 63 50 99Q40 69 5 44M11 34Q68 73 56 90Q62 71 11 34M17 18Q59 45 71 80Q45 39 17 18M60 43Q83 10 89-8Q89 8 60 43M67 52Q94 10 97-11Q101 13 67 52M81 53Q104 19 106 1Q110 19 81 53',
    fill: '#fff',
    opacity: 0.25,
  }) +
  tag('path', {
    d: 'M12 25Q46 53 48 61M24 20Q54 43 61 62M17 58Q41 74 41 87M24 38Q56 57 60 81M14 46Q22 50 33 61M75 46Q94 14 99-3M60 40Q81 13 84 5M89 37Q96 33 108 2M78 32Q96 5 95-5M47 77Q66 97 40 104',
    stroke: '#fff',
    'stroke-width': 1.65,
    opacity: 0.18,
  })

/**
 * Both arms meet at (50, 34) and share the curve where one crosses the other.
 * The bends are relative so the same curves fit the next row and column.
 */
const CROSSING = 'C65 55 62 43 74 68Q80 74 75 85'
const RISE = 'c8-7 3-21 15-30q8-6 9-16'
const DIP = 'c-3 7-11 7-15 18q-1 3-10 16'
const TURN = 'q2-11-8-19-8-9-16-20'

const stitch = ({ id, small }: Rig): string =>
  tag(
    'g',
    { id: `${id}-v`, fill: 'none' },
    tag('path', {
      d: `M0 46${RISE}C26 16 42 18 50 34${CROSSING}${DIP}C42 103 26 101 24 85${TURN}`,
      fill: `url(#${id}-a)`,
    }) +
      tag('path', {
        d: `M75 0${DIP}${CROSSING}C82 71 91 63 100 46${RISE}${TURN}C91-22 82-14 75 0`,
        fill: `url(#${id}-z)`,
      }) +
      (small ? '' : fibres()),
  )

/** A stitch straddles the tile. Its three neighbours complete the cut loops. */
export const crochetPaints = (rig: Rig): string => {
  const { id, small } = rig
  const width = small ? 14 : 8
  const loops = [-85, 0].map((y) =>
    [-100, 0].map((x) => tag('use', { href: `#${id}-v`, x, y })).join(''),
  )

  return (
    yarn(`${id}-a`, 'translate(37 54) rotate(-37)') +
    yarn(`${id}-z`, 'translate(87 29) rotate(32)') +
    stitch(rig) +
    tag(
      'pattern',
      {
        id: `${id}-yarn`,
        patternUnits: 'userSpaceOnUse',
        width,
        height: width * 0.75,
        viewBox: '0 -44 100 85',
        preserveAspectRatio: 'none',
        patternTransform: 'rotate(2) scale(1 -1)',
      },
      loops.join(''),
    )
  )
}

export const crochetMarkup = ({ id }: Rig): string =>
  tag('path', { d: 'M-100-100H100V100H-100Z', fill: `url(#${id}-yarn)` })
