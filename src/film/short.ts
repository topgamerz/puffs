/** Writes a number in as few characters as possible. */
export const short = (value: number, decimals = 2): string => {
  const scale = 10 ** decimals
  const text = String(Math.round(value * scale) / scale)

  if (text.startsWith('0.')) return text.slice(1)

  return text.startsWith('-0.') ? `-${text.slice(2)}` : text
}
