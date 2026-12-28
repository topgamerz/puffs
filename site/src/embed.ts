import type { Address } from './address.ts'
import { writeAddress } from './address.ts'

const SITE = 'https://example.com'

const ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '"': '&quot;',
  '<': '&lt;',
}

export const webAddress = (address: Address): string => {
  return SITE + writeAddress(address)
}

export const imageTag = (address: Address): string => {
  const alt = address.name.replaceAll(/[&"<]/g, (char) => ENTITIES[char]!)

  return `<img
  src="${webAddress(address)}"
  alt="${alt}"
  width="96"
  height="96"
/>`
}

export const markdownImage = (address: Address): string => {
  const alt = address.name.replaceAll(/[\\[\]]/g, String.raw`\$&`)

  return `![${alt}](${webAddress(address)})`
}
