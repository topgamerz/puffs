import { lerp } from '../core/geometry.ts'
import { short } from './short.ts'

/** Text with numbers in it, taken apart so that it can be interpolated. */
export interface Values {
  readonly pieces: readonly string[]
  readonly isHex: readonly boolean[]
  readonly numbers: readonly number[]
}

const TOKEN = /#[\da-f]{6}|-?\d*\.?\d+/gi

const channelsOf = (hex: string): number[] => {
  return [1, 3, 5].map((start) => {
    return Number.parseInt(hex.slice(start, start + 2), 16)
  })
}

const hexOf = (channels: readonly number[]): string => {
  const digits = channels.map((channel) => {
    return Math.round(channel).toString(16).padStart(2, '0')
  })

  return `#${digits.join('')}`
}

export const parse = (text: string): Values => {
  const tokens = text.match(TOKEN) ?? []

  return {
    pieces: text.split(TOKEN),
    isHex: tokens.map((token) => token.startsWith('#')),
    numbers: tokens.flatMap((token) => {
      return token.startsWith('#') ? channelsOf(token) : [Number(token)]
    }),
  }
}

export const print = (
  { pieces, isHex, numbers }: Values,
  decimals = 2,
): string => {
  let text = pieces[0]!
  let next = 0

  for (const [index, hex] of isHex.entries()) {
    const taken = numbers.slice(next, next + (hex ? 3 : 1))
    const token = hex ? hexOf(taken) : short(taken[0]!, decimals)
    // Two numbers may have had nothing but a minus sign between them.
    const isStuck = index > 0 && !pieces[index] && !token.startsWith('-')

    text += (isStuck ? ' ' : '') + token + pieces[index + 1]!
    next += taken.length
  }

  return text
}

export const mixValues = (from: Values, to: Values, amount: number): Values => {
  if (from.numbers.length !== to.numbers.length) return amount < 0.5 ? from : to

  return {
    ...to,
    numbers: to.numbers.map((number, index) => {
      return lerp(from.numbers[index]!, number, amount)
    }),
  }
}
