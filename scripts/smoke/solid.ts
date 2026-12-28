import type { Stage } from './stage.ts'
import { inBothFormats } from './stage.ts'

/** Where each version of Solid keeps its renderer, its types and its tools. */
interface Line {
  readonly web: string
  readonly jsx: string
  readonly plugin: string
}

const SOLID_1: Line = {
  web: 'solid-js/web',
  jsx: 'solid-js',
  plugin: 'vite-plugin-solid',
}

const SOLID_2: Line = {
  web: '@solidjs/web',
  jsx: '@solidjs/web',
  plugin: '@solidjs/vite-plugin',
}

const APP = `
import { createSignal } from 'solid-js'
import { Botijo } from 'botijo/solid'

export const App = () => {
  const [state, setState] = createSignal('idle')
  let bot

  const handleClick = () => {
    bot.play('spin')
    setState('thinking')
  }

  return (
    <Botijo
      ref={bot}
      name="ada"
      state={state()}
      animate={false}
      onClick={handleClick}
    />
  )
}
`

const TYPES = `
import { Botijo } from 'botijo/solid'

export const right = <Botijo state="thinking" onClick={(event) => event.x} />

// @ts-expect-error unknown attribute
export const wrong = <Botijo className="avatar" />

// @ts-expect-error no event has that
export const loose = <Botijo onClick={(event) => event.nothing} />
`

const CHECKS = `
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { JSDOM, VirtualConsole } from 'jsdom'
import { body, head } from './dist/server/server.js'

const complaints = []
const virtualConsole = new VirtualConsole()

for (const kind of ['warn', 'error', 'jsdomError']) {
  virtualConsole.on(kind, (...parts) => complaints.push(parts.join(' ')))
}

const page = new JSDOM(head + '<main>' + body + '</main>', {
  runScripts: 'dangerously',
  virtualConsole,
})
const { document } = page.window
const sent = document.querySelector('svg')

assert.match(sent.innerHTML, /data-b="skin"/)

page.window.matchMedia = () => new page.window.EventTarget()
page.window.IntersectionObserver = class {
  observe() {}
  unobserve() {}
}
page.window.eval(await readFile('dist/client/client.js', 'utf8'))

const idle = sent.innerHTML

assert.ok(document.querySelector('svg') === sent, 'The <svg> was replaced')

sent.dispatchEvent(new page.window.MouseEvent('click', { bubbles: true }))
await new Promise((resolve) => setTimeout(resolve, 50))

assert.match(sent.innerHTML, /data-b="skin"/)
assert.notEqual(sent.innerHTML, idle)
assert.deepEqual(complaints, [])
`

/** Checks the types, renders on the server and hydrates in a browser. */
const asApp = ({ web, jsx, plugin }: Line) => {
  const compilerOptions = {
    jsx: 'preserve',
    jsxImportSource: jsx,
    module: 'esnext',
    moduleResolution: 'bundler',
    noEmit: true,
    strict: true,
    types: [],
  }

  return {
    files: {
      'package.json': '{ "private": true, "type": "module" }',
      'tsconfig.json': JSON.stringify({ compilerOptions }),
      'types.tsx': TYPES,
      'app.jsx': APP,
      'client.jsx': `
import { hydrate } from '${web}'
import { App } from './app.jsx'

hydrate(() => <App />, document.querySelector('main'))
`,
      'server.jsx': `
import { generateHydrationScript, renderToString } from '${web}'
import { App } from './app.jsx'

export const head = generateHydrationScript()

export const body = renderToString(() => <App />)
`,
      'build.js': `
import { build } from 'vite'
import solid from '${plugin}'

await build({
  plugins: [solid({ ssr: true })],
  build: {
    outDir: 'dist/client',
    rollupOptions: {
      input: 'client.jsx',
      output: { format: 'iife', entryFileNames: 'client.js' },
    },
  },
})

await build({
  plugins: [solid({ ssr: true })],
  build: { outDir: 'dist/server', ssr: 'server.jsx' },
})
`,
      'check.js': CHECKS,
    },
    runs: [
      ['npx', 'tsc'],
      ['node', 'build.js'],
      ['node', 'check.js'],
    ],
  } as const
}

/** Without the \`solid\` condition, as plain Node does it. */
const compiled = inBothFormats(
  { web: '@solidjs/web', botijoSolid: 'botijo/solid' },
  `
const bot = () => web.createComponent(botijoSolid.Botijo, { name: 'ada' })

assert.match(web.renderToString(bot), /data-b="skin"/)
`,
)

const solid1 = asApp(SOLID_1)
const app2 = asApp(SOLID_2)
const solid2 = {
  files: { ...app2.files, ...compiled.files },
  runs: [...app2.runs, ...compiled.runs],
}

export const SOLID: readonly Stage[] = [
  {
    peers: [
      'solid-js@1.8.0',
      'babel-preset-solid@1.8.0',
      'vite-plugin-solid@2.7.2',
      'vite@4',
      'jsdom',
      'typescript',
    ],
    ...solid1,
  },
  {
    peers: ['solid-js@1', 'vite-plugin-solid@2', 'vite', 'jsdom', 'typescript'],
    ...solid1,
  },
  {
    peers: [
      'solid-js@2.0.0',
      '@solidjs/web@2.0.0',
      '@solidjs/vite-plugin@3.0.0',
      'vite',
      'jsdom',
      'typescript',
    ],
    ...solid2,
  },
  {
    peers: [
      'solid-js@latest',
      '@solidjs/web@latest',
      '@solidjs/vite-plugin@latest',
      'vite',
      'jsdom',
      'typescript',
    ],
    ...solid2,
  },
]
