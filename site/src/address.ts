import { botijoUrl } from 'botijo/server'

export type Param = readonly [key: string, value: string]

/** The address of a bot, taken apart. */
export interface Address {
  readonly name: string
  readonly params: readonly Param[]
}

const FOLDER = '/botijo'

const decode = (text: string): string => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

/** A server only reads the first one of each. */
const isFirst = (
  [key]: Param,
  index: number,
  params: readonly Param[],
): boolean => {
  return params.findIndex(([other]) => other === key) === index
}

/** Understands whatever somebody types, a whole address of the web included. */
export const readAddress = (text: string): Address => {
  const [path = '', ...query] = text.trim().split('?')
  const folder = path.lastIndexOf('/') + 1

  return {
    name: decode(path.slice(folder)).replace(/\.svg$/i, ''),
    params: [...new URLSearchParams(query.join('?'))].filter(isFirst),
  }
}

export const writeAddress = (
  { name, params }: Address,
  folder = FOLDER,
): string => {
  const query = new URLSearchParams(params.map(([...param]) => param))
    .toString()
    .replaceAll('%2C', ',')
    .replaceAll(/=(?=&|$)/g, '')

  return botijoUrl(folder, { name }) + (query && `?${query}`)
}

/** The same address, as one would type it. */
export const spellAddress = (address: Address): string => {
  return decodeURI(writeAddress(address).replaceAll('%25', '%2525'))
}

/** Changes a param, or puts it at the end. */
export const setParam = (
  { name, params }: Address,
  key: string,
  value: string,
): Address => {
  const isThere = params.some(([other]) => other === key)

  return {
    name,
    params: isThere
      ? params.map((param) => (param[0] === key ? [key, value] : param))
      : [...params, [key, value]],
  }
}

export const dropParam = ({ name, params }: Address, key: string): Address => {
  return { name, params: params.filter(([other]) => other !== key) }
}
