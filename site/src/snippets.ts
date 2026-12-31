import type { BotijoOptions, ShapeDefinition } from 'botijo'

type Entry = readonly [key: string, value: unknown]

const LINE = 64

const quote = (value: unknown): string => {
  if (typeof value === 'string') return `'${value.replace(/[\\']/g, '\\$&')}'`
  if (Array.isArray(value)) return `[${value.map(quote).join(', ')}]`

  return String(value)
}

const entriesOf = (options: BotijoOptions): Entry[] => {
  return Object.entries(options).filter(([, value]) => value !== undefined)
}

const escapeAttr = (text: string): string => {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
}

const jsxAttr = ([key, value]: Entry): string => {
  if (value === true) return key
  if (typeof value === 'string' && !/["&{]/.test(value)) {
    return `${key}="${value}"`
  }

  return `${key}={${quote(value)}}`
}

const vueAttr = ([key, value]: Entry): string => {
  if (value === true) return key
  if (typeof value === 'string') return `${key}="${escapeAttr(value)}"`

  return `:${key}="${quote(value)}"`
}

const element = (attrs: readonly string[], indent = ''): string => {
  const short = `<Botijo ${attrs.join(' ')} />`

  if (short.length + indent.length <= LINE) return indent + short

  return [
    `${indent}<Botijo`,
    ...attrs.map((attr) => `${indent}  ${attr}`),
    `${indent}/>`,
  ].join('\n')
}

export const reactElement = (options: BotijoOptions): string => {
  return element(entriesOf(options).map(jsxAttr))
}

const jsxSnippet = (options: BotijoOptions, from: string): string => {
  return `import { Botijo } from 'botijo/${from}'

${reactElement(options)}`
}

export const reactSnippet = (options: BotijoOptions): string => {
  return jsxSnippet(options, 'react')
}

export const solidSnippet = (options: BotijoOptions): string => {
  return jsxSnippet(options, 'solid')
}

export const preactSnippet = (options: BotijoOptions): string => {
  return jsxSnippet(options, 'preact')
}

export const svelteSnippet = (options: BotijoOptions): string => {
  return `<script>
  import { Botijo } from 'botijo/svelte'
</script>

${reactElement(options)}`
}

export const vueSnippet = (options: BotijoOptions): string => {
  return `<script setup>
import { Botijo } from 'botijo/vue'
</script>

<template>
${element(entriesOf(options).map(vueAttr), '  ')}
</template>`
}

const properties = (options: BotijoOptions): string => {
  const lines = entriesOf(options).map(([key, value]) => {
    return `  ${key}: ${quote(value)},`
  })

  return lines.join('\n')
}

export const jsSnippet = (options: BotijoOptions): string => {
  return `import { mountBotijo } from 'botijo'

const botijo = mountBotijo('#botijo', {
${properties(options)}
})`
}

export const serverSnippet = (options: BotijoOptions): string => {
  const still = {
    ...options,
    animate: undefined,
    follow: undefined,
    interactive: undefined,
    speed: undefined,
    size: options.size ?? 512,
  }

  return `import { renderBotijo } from 'botijo'

const svg = renderBotijo({
${properties(still)}
})`
}

const measurements = (shape: ShapeDefinition): string => {
  if (shape.radii) return `  radii: ${quote(shape.radii)},`

  const parts = shape.parts ?? shape.contour
  const lines = parts.map((part) => `    ${quote(part)},`)
  const field = shape.parts ? 'parts' : 'contour'
  const settings = shape.parts
    ? { softness: shape.softness }
    : { center: shape.center }
  const extra = Object.entries(settings)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `  ${key}: ${quote(value)},`)

  return [...extra, `  ${field}: [`, ...lines, '  ],'].join('\n')
}

export const shapeSnippet = (shape: ShapeDefinition): string => {
  return `import { defineShape } from 'botijo'
import { Botijo } from 'botijo/react'

const shape = defineShape({
${measurements(shape)}
})

export const Logo = () => (
  <Botijo shape={shape} color="tangerine" eyes="dot" />
)`
}

export const SNIPPETS = {
  React: reactSnippet,
  Vue: vueSnippet,
  Svelte: svelteSnippet,
  Solid: solidSnippet,
  Preact: preactSnippet,
  JavaScript: jsSnippet,
  Server: serverSnippet,
}
