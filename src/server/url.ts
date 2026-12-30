import { spotWithin } from '../drawing.ts'
import type { BotijoOptions } from '../options.ts'
import { levelOf } from '../still.ts'

type Param = readonly [key: string, value: unknown]

/** Names that an address would lose or change if they went as they are. */
const SLIPPERY = /^\.{0,2}$|\.svg$/i
/** Halves of a character. They cannot be written in an address. */
const BROKEN = /\p{Surrogate}/gu
/** Fine in an address, but not in the Markdown or the HTML around it. */
const RISKY = /[!'()*]/g

const encode = (value: unknown): string => {
  const text = String(value).replaceAll(BROKEN, '\uFFFD')

  return encodeURIComponent(text).replaceAll(RISKY, (char) => {
    return `%${char.charCodeAt(0).toString(16).toUpperCase()}`
  })
}

const bare = (tint: unknown): string => String(tint).replace('#', '')

const paramsOf = (options: BotijoOptions): Param[] => {
  const { state, shape, color, eyes, finish, shadow } = options
  const { size, animate, speed, label } = options
  const spot = spotWithin(options)

  return [
    ['state', state],
    ['shape', shape],
    ['color', color && [color].flat().map(bare).join()],
    ['eyes', eyes],
    ['finish', finish],
    ['badge', options.badge],
    ['badgeCorner', options.badgeCorner],
    ['badgeColor', options.badgeColor && bare(options.badgeColor)],
    ['shadow', shadow],
    ['size', size && Number(size)],
    ['animate', animate === true],
    ['speed', speed],
    ['level', levelOf(options)],
    ['lookAt', spot && `${spot.x},${spot.y}`],
    ['label', label],
  ]
}

const print = ([key, value]: Param): string => {
  return value === true ? key : `${key}=${encode(value).replaceAll('%2C', ',')}`
}

/** An object is a state or a body of your own, which have no name to send. */
const isSaid = ([, value]: Param): boolean => {
  return Boolean(value === 0 || value) && typeof value !== 'object'
}

/**
 * Writes the address of a bot, for a server that answers with `serveBotijo`.
 * `base` is where it is, such as `'/botijo'`. Unlike a component, the bot
 * holds still unless you ask for `animate`.
 */
export const botijoUrl = (
  base: string,
  options: BotijoOptions = {},
): string => {
  const name = options.name ?? ''
  const file = encode(name) + (SLIPPERY.test(name) ? '.svg' : '')
  const query = paramsOf(options).filter(isSaid).map(print).join('&')

  return `${base.replace(/\/+$/, '')}/${file}${query && `?${query}`}`
}
