import { appendFile, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { createServer, defineConfig } from 'vite'
import { solid } from '../scripts/build/solid.ts'
import { bots } from './bots.ts'

const ROOT = import.meta.dirname
const BASE = '/botijo/'
const MAIN_FONT = /gabarito-latin-wght.*\.woff2$/
const GUIDES = ['about', 'contact', 'docs', 'privacy']
const LICENSES = 'licenses.md'

const alias = {
  'botijo/react': resolve(ROOT, '../src/react/index.ts'),
  'botijo/vue': resolve(ROOT, '../src/vue/index.ts'),
  'botijo/svelte': resolve(ROOT, '../src/svelte/index.ts'),
  'botijo/solid': resolve(ROOT, '../src/solid/index.ts'),
  'botijo/preact': resolve(ROOT, '../src/preact/index.ts'),
  'botijo/audio': resolve(ROOT, '../src/audio/index.ts'),
  'botijo/server': resolve(ROOT, '../src/server/index.ts'),
  botijo: resolve(ROOT, '../src/index.ts'),
}

const preloadFont = (): Plugin => {
  return {
    name: 'preload-font',
    transformIndexHtml: (_, { bundle = {} }) => {
      const font = Object.keys(bundle).find((file) => MAIN_FONT.test(file))

      if (!font) return []

      return [
        {
          tag: 'link',
          attrs: {
            rel: 'preload',
            as: 'font',
            type: 'font/woff2',
            crossorigin: '',
            href: BASE + font,
          },
        },
      ]
    },
  }
}

const readReference = async (): Promise<string> => {
  const text = await readFile(resolve(ROOT, '../README.md'), 'utf8')

  return `# botijo\n\n${text.replace(/^(?:<p align="center">[\s\S]*?<\/p>\s*)+/, '')}`
}

/** Vite collects JavaScript notices. Include the site itself and its font files. */
const includeLicenses = async (): Promise<void> => {
  const sources = {
    botijo: '../LICENSE',
    Gabarito: '../node_modules/@fontsource-variable/gabarito/LICENSE',
    'Spline Sans Mono':
      '../node_modules/@fontsource-variable/spline-sans-mono/LICENSE',
  }
  const notices = await Promise.all(
    Object.entries(sources).map(async ([name, file]) => {
      const text = await readFile(resolve(ROOT, file), 'utf8')
      return `\n## ${name}\n\n${text.trim()}\n`
    }),
  )
  await appendFile(resolve(ROOT, 'dist', LICENSES), notices.join(''))
}

/** Keep the text reference in sync with the exact version used by the examples. */
const reference = (): Plugin => {
  const fileName = 'llms-full.txt'
  return {
    name: 'botijo-reference',
    configureServer: ({ middlewares }) => {
      middlewares.use(BASE + fileName, (_, response, next) => {
        response.setHeader('Content-Type', 'text/plain; charset=utf-8')
        void readReference().then((text) => response.end(text), next)
      })
    },
    async generateBundle() {
      this.emitFile({ type: 'asset', fileName, source: await readReference() })
    },
  }
}

const prerender = (): Plugin => {
  return {
    name: 'prerender',
    apply: 'build',
    closeBundle: async () => {
      const server = await createServer({
        configFile: false,
        root: ROOT,
        base: BASE,
        resolve: { alias },
        optimizeDeps: { noDiscovery: true },
        server: { middlewareMode: true, ws: false },
        appType: 'custom',
        logLevel: 'error',
      })

      try {
        const { render } = (await server.ssrLoadModule('/src/server.tsx')) as {
          render: () => string
        }
        const page = resolve(ROOT, 'dist/index.html')
        const html = await readFile(page, 'utf8')

        await writeFile(page, html.replace('<!--app-->', render()))
        await includeLicenses()
      } finally {
        await server.close()
      }
    },
  }
}

export default defineConfig({
  root: ROOT,
  base: BASE,
  define: {
    __VUE_OPTIONS_API__: false,
    __VUE_PROD_DEVTOOLS__: false,
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
  },
  resolve: { alias },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    license: { fileName: LICENSES },
    rolldownOptions: {
      input: [
        'index.html',
        '404.html',
        'view.html',
        ...GUIDES.map((name) => `${name}/index.html`),
      ].map((file) => resolve(ROOT, file)),
    },
  },
  plugins: [
    solid(),
    svelte({ configFile: false }),
    react({ exclude: [/\/node_modules\//, /\/src\/solid\//] }),
    preloadFont(),
    reference(),
    prerender(),
    bots(),
  ],
})
