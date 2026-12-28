import type { BotijoOptions, Color } from 'botijo'
import { COLORS, traitsOf } from 'botijo'

export const paintOf = (name: string): string => COLORS[traitsOf(name).color]

/** The colour a bot ends up with, whatever it was asked for. */
export const tintOf = ({ name = '', color }: BotijoOptions): string => {
  const [tint = ''] = [color].flat()

  if (/^#(?:[\da-f]{3}){1,2}$/i.test(tint)) return tint

  return COLORS[tint as Color] ?? paintOf(name)
}
