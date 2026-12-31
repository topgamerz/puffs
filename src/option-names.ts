import type { BotijoOptions } from './options.ts'

const NAMES: Readonly<Record<keyof BotijoOptions, true>> = {
  name: true,
  state: true,
  shape: true,
  color: true,
  eyes: true,
  finish: true,
  badge: true,
  badgeCorner: true,
  badgeColor: true,
  shadow: true,
  size: true,
  animate: true,
  follow: true,
  lookAt: true,
  interactive: true,
  level: true,
  speed: true,
  label: true,
}

export const isOption = (key: string): key is keyof BotijoOptions => {
  return Object.hasOwn(NAMES, key)
}
