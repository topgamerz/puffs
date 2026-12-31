import { TAU, lerp } from './geometry.ts'
import type { Oklch, Point } from './types.ts'

/** Shortest way from one angle to another. */
export const turnBetween = (from: number, to: number): number => {
  const turn = (to - from + TAU / 2) % TAU

  return (turn < 0 ? turn + TAU : turn) - TAU / 2
}

const HEX = /^#(?:[\da-f]{3}|[\da-f]{6})$/i

export const isHex = (value: unknown): value is `#${string}` => {
  return typeof value === 'string' && HEX.test(value)
}

const toLinear = (value: number): number => {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

const toGamma = (value: number): number => {
  return value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055
}

type Channels = readonly [number, number, number]

const parse = (hex: string): Channels => {
  const wide =
    hex.length === 4 ? hex.replace(/[\da-f]/gi, (digit) => digit + digit) : hex
  const value = Number.parseInt(wide.slice(1), 16)

  return [value >> 16, (value >> 8) & 255, value & 255]
}

const toLinearRgb = ([lightness, chroma, hue]: Oklch): Channels => {
  const a = chroma * Math.cos(hue)
  const b = chroma * Math.sin(hue)
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3

  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

const fitsGamut = (rgb: readonly number[]): boolean => {
  return rgb.every((value) => value > -0.0005 && value < 1.0005)
}

const write = (channels: readonly number[]): string => {
  return `#${channels
    .map((value) => Math.round(value).toString(16).padStart(2, '0'))
    .join('')}`
}

const toByte = (value: number): number => {
  return Math.min(1, Math.max(0, toGamma(value))) * 255
}

export const toOklch = (hex: string): Oklch => {
  const [r, g, b] = parse(hex).map((value) => toLinear(value / 255)) as [
    number,
    number,
    number,
  ]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const labA = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const labB = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s

  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(labA, labB),
    Math.atan2(labB, labA),
  ]
}

export const toHex = ([lightness, chroma, hue]: Oklch): string => {
  const l = Math.min(1, Math.max(0, lightness))
  let c = Math.max(0, chroma)
  let rgb = toLinearRgb([l, c, hue])

  while (c > 0.002 && !fitsGamut(rgb)) {
    c *= 0.94
    rgb = toLinearRgb([l, c, hue])
  }

  return write(rgb.map(toByte))
}

const GREY = 0.03

const axesOf = ([, chroma, hue]: Oklch): Point => {
  return [chroma * Math.cos(hue), chroma * Math.sin(hue)]
}

const across = (from: Oklch, to: Oklch, amount: number): Oklch => {
  const [fromA, fromB] = axesOf(from)
  const [toA, toB] = axesOf(to)
  const a = lerp(fromA, toA, amount)
  const b = lerp(fromB, toB, amount)

  return [lerp(from[0], to[0], amount), Math.hypot(a, b), Math.atan2(b, a)]
}

const around = (from: Oklch, to: Oklch, amount: number): Oklch => {
  return [
    lerp(from[0], to[0], amount),
    lerp(from[1], to[1], amount),
    from[2] + turnBetween(from[2], to[2]) * amount,
  ]
}

/**
 * Two vivid colours travel around the hue circle, so they never meet in grey.
 * A grey is at its centre: from there, or to there, the way is straight.
 */
export const mix = (from: string, to: string, amount: number): string => {
  const start = toOklch(from)
  const end = toOklch(to)
  const path = Math.min(start[1], end[1]) < GREY ? across : around

  return toHex(path(start, end, amount))
}

/** A colour under a thin coat of another, as a browser would paint it. */
export const coated = (hex: string, coat: string, amount: number): string => {
  const over = parse(coat)

  return write(parse(hex).map((value, at) => lerp(value, over[at]!, amount)))
}
