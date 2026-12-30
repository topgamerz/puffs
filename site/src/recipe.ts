import type {
  Badge,
  BadgeCorner,
  BotijoOptions,
  Eyes,
  Finish,
  Shape,
  State,
  Tint,
} from 'botijo'
import { CATALOG, defineState, traitsOf } from 'botijo'

export interface Recipe {
  readonly name?: string
  readonly shape: Shape
  readonly color: Tint
  readonly shade: Tint | 'none'
  readonly eyes: Eyes
  readonly finish: Finish
  readonly state: State
  readonly badge: Badge | 'auto'
  readonly badgeCorner: BadgeCorner
  readonly badgeColor: Tint | 'auto'
  readonly speed: number
  readonly follow: boolean
  readonly interactive: boolean
  readonly shadow: boolean
}

export const FIRST: Recipe = {
  shape: 'cloud',
  color: 'sky',
  shade: 'lilac',
  eyes: 'pill',
  finish: 'gloss',
  state: 'idle',
  badge: 'auto',
  badgeCorner: 'top-right',
  badgeColor: 'auto',
  speed: 1,
  follow: true,
  interactive: true,
  shadow: false,
}

const oneOf = <Value>(values: readonly Value[]): Value => {
  return values[Math.floor(Math.random() * values.length)]!
}

export const surprise = (): Recipe => {
  return {
    ...FIRST,
    shape: oneOf(CATALOG.shape),
    color: oneOf(CATALOG.color),
    shade: Math.random() < 0.5 ? 'none' : oneOf(CATALOG.color),
    eyes: oneOf(CATALOG.eyes),
    finish: oneOf(CATALOG.finish),
  }
}

export const recipeFor = (name: string): Recipe => {
  const { shape, color, eyes } = traitsOf(name)

  return { ...FIRST, name, shape, color, eyes, shade: 'none' }
}

export const badgeOf = ({ badge, state }: Recipe): Badge => {
  return badge === 'auto'
    ? (defineState({ from: state }).badge ?? 'none')
    : badge
}

export const optionsOf = (recipe: Recipe): BotijoOptions => {
  const {
    name,
    shape,
    color,
    shade,
    eyes,
    finish,
    state,
    badge,
    badgeCorner,
    badgeColor,
    speed,
    follow,
    interactive,
    shadow,
  } = recipe
  const traits = name === undefined ? undefined : traitsOf(name)
  const paint = shade === 'none' ? color : ([color, shade] as const)
  const pinned = badgeOf(recipe) !== 'none'

  return {
    name,
    shape: shape === traits?.shape ? undefined : shape,
    color: paint === traits?.color ? undefined : paint,
    eyes: eyes === traits?.eyes ? undefined : eyes,
    finish: finish === 'gloss' ? undefined : finish,
    state: state === 'idle' ? undefined : state,
    badge: badge === 'auto' ? undefined : badge,
    badgeCorner:
      pinned && badgeCorner !== 'top-right' ? badgeCorner : undefined,
    badgeColor: pinned && badgeColor !== 'auto' ? badgeColor : undefined,
    speed: speed === 1 ? undefined : speed,
    follow: follow || undefined,
    interactive: interactive || undefined,
    shadow: shadow || undefined,
  }
}
