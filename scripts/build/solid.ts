import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { transform } from '@solidjs/compiler'
import type { AddonFunction } from 'rolldown'
import { transformSync } from 'rolldown/utils'
import type { Plugin } from 'vite'

const SOURCE = resolve(import.meta.dirname, '../../src/solid')
const COMPONENT = resolve(SOURCE, 'botijo.tsx')

const SOLID_1_HINT =
  '// Built for Solid 2. In Solid 1, add "solid" to the resolve conditions.'

/** Compiles the Solid component, and nothing else, for Solid 2. */
export const solid = (): Plugin => {
  return {
    name: 'solid',
    enforce: 'pre',
    transform: {
      filter: { id: /\/src\/solid\/\w+\.tsx/ },
      handler(source, id) {
        const isServer =
          id.endsWith('?ssr') || this.environment?.config.consumer === 'server'
        const { code, map } = transform(source, {
          filename: id.replace('?ssr', ''),
          generate: isServer ? 'ssr' : 'dom',
          hydratable: true,
          sourceMap: true,
        })

        return { code, map: map ?? null, moduleType: 'ts' }
      },
    },
  }
}

/**
 * Ships the component in two more ways: for the server, and as JSX that the
 * tools of Solid compile for the version they find.
 */
export const solidVariants = (): Plugin => {
  return {
    name: 'solid-variants',
    options: (options) => {
      return {
        ...options,
        input: {
          ...(options.input as Record<string, string>),
          'solid-bot': resolve(SOURCE, 'create-bot.ts'),
          'solid-server': `${COMPONENT}?ssr`,
        },
      }
    },
    load: {
      filter: { id: /\?ssr$/ },
      handler: (id) => readFile(id.replace('?ssr', ''), 'utf8'),
    },
    async generateBundle({ format }) {
      if (format !== 'es') return

      const source = await readFile(COMPONENT, 'utf8')
      const { code } = transformSync(COMPONENT, source, { jsx: 'preserve' })

      this.emitFile({
        type: 'asset',
        fileName: 'solid.jsx',
        source: code.replace('./create-bot.ts', './solid-bot.js'),
      })
    },
  }
}

/**
 * `JSX` comes from another package in each version of Solid, so one of the two
 * imports in the declarations never resolves. Every other file is left alone:
 * an empty banner would still add a line to it.
 */
export const solidBanner = (({ fileName }) => {
  if (fileName.startsWith('solid.d.')) return '// @ts-nocheck'
  if (/^solid(-server)?\.c?js$/.test(fileName)) return SOLID_1_HINT

  return undefined
}) as AddonFunction
