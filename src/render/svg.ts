import type { BotijoOptions } from '../options.ts'
import type { Attrs } from './nodes.ts'

export const DEFAULT_SIZE = 64

export const VIEW_BOX = '0 0 100 100'

export const svgAttrs = ({ size, label }: BotijoOptions): Attrs => {
  return {
    viewBox: VIEW_BOX,
    width: size ?? DEFAULT_SIZE,
    height: size ?? DEFAULT_SIZE,
    overflow: 'visible',
    role: label ? 'img' : undefined,
    'aria-label': label || undefined,
    'aria-hidden': label ? undefined : 'true',
  }
}
