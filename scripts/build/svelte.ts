import { readFile } from 'node:fs/promises'
import { preprocess } from 'svelte/compiler'
import type { TsdownPlugin } from 'tsdown'
import { transformWithOxc } from 'vite'

const COMPONENT = 'svelte/Botijo.svelte'

const toJavaScript = async ({ content }: { readonly content: string }) => {
  const { code } = await transformWithOxc(content, 'script.ts', {
    typescript: { onlyRemoveTypeImports: true, rewriteImportExtensions: true },
  })

  return { code: `\n${code}`, attributes: {} }
}

/**
 * Svelte components are published as source, and whoever installs them
 * compiles them. Only their types are taken out.
 */
export const svelteSource = (): TsdownPlugin => {
  return {
    name: 'svelte-source',
    async generateBundle({ format }) {
      if (format !== 'es') return

      const source = await readFile(`src/${COMPONENT}`, 'utf8')
      const { code } = await preprocess(source, { script: toJavaScript })

      this.emitFile({ type: 'asset', fileName: COMPONENT, source: code })
    },
  }
}
