const FNV_OFFSET = 2166136261
const FNV_PRIME = 16777619
const UINT32 = 2 ** 32

export const hash = (text: string): number => {
  let value = FNV_OFFSET

  for (const char of text) {
    value = Math.imul(value ^ char.codePointAt(0)!, FNV_PRIME)
  }

  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b)
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35)

  return (value ^ (value >>> 16)) >>> 0
}

export const unit = (seed: string, key: string): number => {
  return hash(`${key}\0${seed}`) / UINT32
}

export const pick = <T extends string>(
  seed: string,
  key: string,
  weights: Readonly<Record<T, number>>,
): T => {
  let winner: T | undefined
  let best = -1

  for (const option in weights) {
    const score = unit(seed, `${key}:${option}`) ** (1 / weights[option])

    if (score > best) {
      best = score
      winner = option
    }
  }

  return winner!
}
