import { round } from '../core/geometry.ts'

type Value = string | number | undefined

export type Attrs = Record<string, Value>

/** What changes in each part of the drawing. `Ink` is how outlines are kept. */
export type Frame<Ink = string> = Record<string, Record<string, Value | Ink>>

const ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
}

export const escape = (value: string | number): string => {
  return String(value).replace(/[&<>"]/g, (char) => ENTITIES[char]!)
}

export const translate = (x: number, y: number): string => {
  return `translate(${round(x)} ${round(y)})`
}

export const tag = (name: string, attrs: Attrs, children = ''): string => {
  let open = `<${name}`

  for (const key in attrs) {
    const value = attrs[key]

    if (value !== undefined) open += ` ${key}="${escape(value)}"`
  }

  return children ? `${open}>${children}</${name}>` : `${open}/>`
}

export const live = (
  frame: Frame,
  key: string,
  name: string,
  attrs: Attrs,
  children = '',
): string => {
  return tag(name, { 'data-b': key, ...attrs, ...frame[key] }, children)
}
