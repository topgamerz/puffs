import { clamp } from '../core/geometry.ts'
import type { BotijoOptions, Spot, Tint } from '../options.ts'

type Params = URLSearchParams

const ON = new Set(['', '1', 'true', 'on', 'yes'])
const LONGEST_NAME = 1024
const LONGEST_VALUE = 200
const BIGGEST = 4096
const FASTEST = 100
const BARE_HEX = /^(?:[\da-f]{3}|[\da-f]{6})$/i
const EXTENSION = /\.svg$/i
/** What XML cannot hold, not even escaped. */
const UNWRITABLE =
  /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu

const textIn = (params: Params, key: string): string | undefined => {
  return params.get(key)?.slice(0, LONGEST_VALUE)
}

const isOn = (params: Params, key: string): boolean => {
  return ON.has(textIn(params, key)?.toLowerCase() ?? 'missing')
}

const numberIn = (
  params: Params,
  key: string,
  low: number,
  high: number,
): number | undefined => {
  const number = Number.parseFloat(textIn(params, key) ?? '')

  return Number.isNaN(number) ? undefined : clamp(number, low, high)
}

const tintOf = (text: string): Tint => {
  return (BARE_HEX.test(text) ? `#${text}` : text) as Tint
}

const colorIn = (params: Params): BotijoOptions['color'] => {
  const [light, shade] = (textIn(params, 'color') ?? '')
    .split(',')
    .map((text) => tintOf(text.trim()))
    .filter(Boolean)

  return light && shade ? [light, shade] : light
}

const spotIn = (params: Params): Spot | undefined => {
  const [x = Number.NaN, y = Number.NaN] = (textIn(params, 'lookAt') ?? '')
    .split(',', 2)
    .map((text) => Number.parseFloat(text))

  return Number.isFinite(x + y) ? { x, y } : undefined
}

const labelIn = (params: Params): string | undefined => {
  return textIn(params, 'label')?.replaceAll(UNWRITABLE, '')
}

const decoded = (text: string): string => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

/** The last part of a path, with or without `.svg`. Any text is a name. */
export const nameIn = ({ pathname }: URL): string => {
  const [last = ''] = pathname.split('/').filter(Boolean).slice(-1)

  return decoded(last).replace(EXTENSION, '').slice(0, LONGEST_NAME)
}

/**
 * Reads the options of a bot from its address. Whatever it does not know is
 * left as it comes, since the library already falls back to the name.
 */
export const optionsIn = (url: URL): BotijoOptions => {
  const params = url.searchParams
  const badgeColor = textIn(params, 'badgeColor')

  return {
    name: nameIn(url),
    state: textIn(params, 'state') as BotijoOptions['state'],
    shape: textIn(params, 'shape') as BotijoOptions['shape'],
    color: colorIn(params),
    eyes: textIn(params, 'eyes') as BotijoOptions['eyes'],
    finish: textIn(params, 'finish') as BotijoOptions['finish'],
    badge: textIn(params, 'badge') as BotijoOptions['badge'],
    badgeCorner: textIn(params, 'badgeCorner') as BotijoOptions['badgeCorner'],
    badgeColor: badgeColor ? tintOf(badgeColor) : undefined,
    shadow: isOn(params, 'shadow'),
    size: numberIn(params, 'size', 1, BIGGEST),
    animate: isOn(params, 'animate'),
    lookAt: spotIn(params),
    level: numberIn(params, 'level', 0, 1),
    speed: numberIn(params, 'speed', 0, FASTEST),
    label: labelIn(params),
  }
}
