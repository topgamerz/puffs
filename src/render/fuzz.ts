import { randomBetween } from './fur.ts'
import type { Attrs } from './nodes.ts'
import { tag } from './nodes.ts'
import type { Rig } from './rig.ts'

/** Short, rounded fibres fade at the tips and at both ends of the tuft. */
export const fuzzTuft = ({ id }: Rig): Attrs => {
  return {
    d: 'M-47 13c-11-5-6-32 3-22q3-17 9-4c-4-10 7-14 7-2q9-16 9 2c-1-14 9-13 8-4 1-17 14-15 7 1q9-9 9 6c-1-18 10-19 8-5q5-10 6 1c3-20 12-17 7-1q10-13 9 2c5-10 8 2 8 7q12 8-2 19Z',
    transform: 'scale(.12 .134)',
    fill: `url(#${id}-mist)`,
  }
}

/** A patch of short fibres, tousled but brushed in the same direction. */
const brush = (count: number): string => {
  // Chosen to cover the whole patch without bunching or leaving gaps.
  const any = randomBetween(1938)
  const pick = (limit: number): number => Math.round(any(0, limit))
  let path = ''

  for (let hair = 0; hair < count; hair++) {
    const root = `M${pick(100)} ${pick(100)}`
    const tip = `${pick(16) - 8} ${pick(16) - 20}`

    path += `${root}q${pick(10) - 5} ${pick(10) - 11} ${tip}`
  }

  return path.replaceAll(' -', '-')
}

let nap = ''
let smallNap = ''

/** Each fibre catches the light just above its own shadow. */
export const fuzzPaints = ({ id, small }: Rig): string => {
  const size = small ? 36 : 22
  const d = small ? (smallNap ||= brush(40)) : (nap ||= brush(156))
  const href = `#${id}-pile`
  const tips = tag(
    'radialGradient',
    { id: `${id}-mist`, cy: 0.68, r: 0.6 },
    tag('stop', { offset: 0.24, 'stop-color': '#fff' }) +
      tag('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }),
  )
  const pile = tag(
    'pattern',
    {
      id: `${id}-nap`,
      patternUnits: 'userSpaceOnUse',
      width: size,
      height: size,
      // Fibres from outside continue right up to the edge of the patch.
      viewBox: '8 0 84 84',
      fill: 'none',
      'stroke-linecap': 'round',
      'stroke-width': small ? 5.5 : 2.9,
    },
    tag('use', { href, stroke: '#201128', 'stroke-opacity': 0.11 }) +
      tag('use', {
        href,
        stroke: '#fff',
        'stroke-opacity': 0.23,
        transform: 'translate(-2 -1)',
      }),
  )

  return tips + tag('path', { id: `${id}-pile`, d }) + pile
}

/** Cross the nap with a finer one so the patches disappear into each other. */
export const fuzzMarkup = ({ id, small }: Rig): string => {
  const fill = `url(#${id}-nap)`

  return (
    tag('circle', { r: 84, fill, transform: 'rotate(-15)' }) +
    (small
      ? ''
      : tag('circle', { r: 130, fill, transform: 'rotate(31) scale(.65)' }))
  )
}
