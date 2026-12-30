import { FINISHES } from './finishes.ts'
import type { Attrs, Frame } from './nodes.ts'
import { live, tag } from './nodes.ts'
import { outlineMarkup } from './outline.ts'
import type { Rig } from './rig.ts'

/** Strokes that add up to a soft shadow, without the cost of a blur. */
const FOLDS = [27, 18, 10, 4] as const
const FEW_FOLDS = [24, 9] as const
/** Fluff also has some light all around, too little to hide its fibres. */
const FUZZ_FOLDS = [29, 20, 11] as const
const HALO = [
  [10, 0.05],
  [4.5, 0.08],
] as const

type Stroke = (attrs: Attrs) => string

const edgeMarkup = ({ id, finish, small }: Rig, stroke: Stroke): string => {
  const { rim, edge } = FINISHES[finish]

  return (
    stroke({
      stroke: `url(#${id}-r)`,
      'stroke-width': small ? 11 : 17,
      'stroke-opacity': rim * (small ? 0.6 : 1),
      filter: small ? undefined : `url(#${id}-f)`,
    }) +
    stroke({
      stroke: `url(#${id}-e)`,
      'stroke-width': 5,
      'stroke-opacity': edge * (small ? 0.7 : 1),
      filter: small ? undefined : `url(#${id}-h)`,
    })
  )
}

const foldsMarkup = (rig: Rig, frame: Frame, stroke: Stroke): string => {
  const { id, small, grain, finish } = rig
  const isFuzz = finish === 'fuzz'
  const folds = small ? FEW_FOLDS : isFuzz ? FUZZ_FOLDS : FOLDS
  const shade = tag(
    'g',
    {
      stroke: `url(#${id}-r)`,
      'stroke-opacity': small ? 0.4 : isFuzz ? 0.15 : 0.23,
    },
    folds.map((width) => stroke({ 'stroke-width': width })).join(''),
  )
  // Safari mixes what goes through a filter in a way that favours the light.
  const share = grain ? 0.6 : 1
  const halo = HALO.map(([width, opacity]) => {
    return stroke({ 'stroke-width': width, 'stroke-opacity': opacity * share })
  })
  const light = isFuzz ? live(frame, 'shine', 'g', {}, halo.join('')) : ''

  return grain
    ? tag('g', { filter: `url(#${id}-i)` }, shade + light)
    : shade + light
}

/** The soft light and shade along the edge that make a body look round. */
export const lightsMarkup = (rig: Rig, frame: Frame): string => {
  const stroke: Stroke = (attrs) => {
    return frame.decal
      ? live(frame, 'decal', 'path', attrs)
      : outlineMarkup(rig, frame, attrs)
  }

  return FINISHES[rig.finish].fabric
    ? foldsMarkup(rig, frame, stroke)
    : edgeMarkup(rig, stroke)
}
