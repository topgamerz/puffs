import { FINISHES } from './finishes.ts'
import type { Attrs, Frame } from './nodes.ts'
import { live, tag } from './nodes.ts'
import { outlineMarkup } from './outline.ts'
import type { Rig } from './rig.ts'

/** Strokes that add up to a soft shadow, without the cost of a blur. */
const FOLDS = [27, 18, 10, 4] as const
const FEW_FOLDS = [24, 9] as const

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

const foldsMarkup = ({ id, small, grain }: Rig, stroke: Stroke): string => {
  const folds = (small ? FEW_FOLDS : FOLDS).map((width) => {
    return stroke({ 'stroke-width': width })
  })

  return tag(
    'g',
    {
      stroke: `url(#${id}-r)`,
      'stroke-opacity': small ? 0.4 : 0.23,
      filter: grain ? `url(#${id}-i)` : undefined,
    },
    folds.join(''),
  )
}

/** The soft light and shade along the edge that make a body look round. */
export const lightsMarkup = (rig: Rig, frame: Frame): string => {
  const stroke: Stroke = (attrs) => {
    return rig.grain
      ? live(frame, 'decal', 'path', attrs)
      : outlineMarkup(rig, frame, attrs)
  }

  return FINISHES[rig.finish].fabric
    ? foldsMarkup(rig, stroke)
    : edgeMarkup(rig, stroke)
}
