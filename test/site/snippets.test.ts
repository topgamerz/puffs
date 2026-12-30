import { expect, test } from 'vitest'
import {
  jsSnippet,
  preactSnippet,
  reactElement,
  reactSnippet,
  serverSnippet,
  shapeSnippet,
  solidSnippet,
  svelteSnippet,
  vueSnippet,
} from '../../site/src/snippets.ts'

test('Should write one attribute per option', () => {
  const options = { name: 'ada', size: 96, follow: true, shape: undefined }

  expect(reactSnippet(options)).toContain(
    '<Botijo name="ada" size={96} follow />',
  )
  expect(vueSnippet(options)).toContain(
    '<Botijo name="ada" :size="96" follow />',
  )
})

test('Should break long elements into lines', () => {
  const options = { name: 'a name that takes a lot of room', size: 96 }

  expect(reactSnippet({ ...options, finish: 'pearl' })).toContain(
    '<Botijo\n  name="a name that takes a lot of room"\n  size={96}\n  finish="pearl"\n',
  )
})

test('Should keep names with quotes valid', () => {
  const options = { name: `"it's" R&D` }

  expect(reactSnippet(options)).toContain(`name={'"it\\'s" R&D'}`)
  expect(reactElement(options)).toBe(`<Botijo name={'"it\\'s" R&D'} />`)
  expect(vueSnippet(options)).toContain(`name="&quot;it's&quot; R&amp;D"`)
  expect(jsSnippet(options)).toContain(`name: '"it\\'s" R&D',`)
})

test('Should not let Svelte read a name with braces as code', () => {
  expect(svelteSnippet({ name: '{ada}' })).toContain(
    `<Botijo name={'{ada}'} />`,
  )
})

test('Should write two colours as a list', () => {
  const options = { color: ['honey', '#ff5c86'] as const }

  expect(reactSnippet(options)).toContain(`color={['honey', '#ff5c86']}`)
  expect(vueSnippet(options)).toContain(`:color="['honey', '#ff5c86']"`)
  expect(jsSnippet(options)).toContain(`color: ['honey', '#ff5c86'],`)
})

test('Should render a still SVG without client-only controls on the server', () => {
  const snippet = serverSnippet({
    name: "O'Neil",
    state: 'happy',
    shadow: true,
    follow: true,
    interactive: true,
    speed: 2,
    animate: 'hover',
  })

  expect(snippet).toBe(`import { renderBotijo } from 'botijo'

const svg = renderBotijo({
  name: 'O\\'Neil',
  state: 'happy',
  shadow: true,
  size: 512,
})`)
  expect(serverSnippet({ size: 128 })).toContain('size: 128,')
})

test('Should write a shape ready to paste', () => {
  const snippet = shapeSnippet({ softness: 4, parts: [[0, 8, 28]] })

  expect(snippet).toContain('softness: 4,\n  parts: [\n    [0, 8, 28],\n  ],')
  expect(snippet).toContain('shape={shape} color="tangerine" eyes="dot"')
})

test('Should import the bot from the framework it is for', () => {
  const options = { name: 'ada', size: 96 }
  const element = '<Botijo name="ada" size={96} />'

  expect(solidSnippet(options)).toBe(
    `import { Botijo } from 'botijo/solid'\n\n${element}`,
  )
  expect(preactSnippet(options)).toBe(
    `import { Botijo } from 'botijo/preact'\n\n${element}`,
  )
  expect(svelteSnippet(options)).toBe(
    `<script>\n  import { Botijo } from 'botijo/svelte'\n</script>\n\n${element}`,
  )
})

test('Should keep the chosen centre for a traced shape and omit unrelated settings', () => {
  const snippet = shapeSnippet({
    contour: [
      [0, 0],
      [90, 0],
      [50, 90],
    ],
    center: [40, 40],
  })

  expect(snippet).toContain('center: [40, 40]')
  expect(snippet).toContain('contour:')
  expect(snippet).not.toMatch(/radii|softness|parts/)
})
