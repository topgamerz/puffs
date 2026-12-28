const toLinear = (value: number): number => {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

const luminance = (hex: string): number => {
  const value = Number.parseInt(hex.slice(1), 16)

  return (
    0.2126 * toLinear((value >> 16) / 255) +
    0.7152 * toLinear(((value >> 8) & 255) / 255) +
    0.0722 * toLinear((value & 255) / 255)
  )
}

/** Contrast ratio of two six-digit hex colours, the way WCAG defines it. */
export const contrast = (a: string, b: string): number => {
  const first = luminance(a) + 0.05
  const second = luminance(b) + 0.05

  return Math.max(first, second) / Math.min(first, second)
}
