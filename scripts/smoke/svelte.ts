import type { Stage } from './stage.ts'

const files = {
  'vite.config.mjs': `
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default { plugins: [svelte()] }
`,
  'app.svelte': `
<script>
  import { Botijo } from 'botijo/svelte'
</script>

<Botijo name="ada" state="thinking" />
`,
  'server.mjs': `
import assert from 'node:assert/strict'
import { render } from 'svelte/server'
import App from './app.svelte'

assert.match(render(App).body, /data-b="skin"/)
`,
  'index.html': '<script type="module" src="/client.mjs"></script>',
  'client.mjs': `
import { hydrate } from 'svelte'
import App from './app.svelte'

hydrate(App, { target: document.body })
`,
}

const runs = [
  ['npx', 'vite', 'build', '--ssr', 'server.mjs', '--outDir', 'dist/server'],
  ['node', 'dist/server/server.mjs'],
  ['npx', 'vite', 'build', '--outDir', 'dist/client'],
] as const

/** The plugin brings the version of Vite that goes with it. */
export const SVELTE: readonly Stage[] = [
  { peers: ['svelte@5.0.0', '@sveltejs/vite-plugin-svelte@4'], files, runs },
  {
    peers: ['svelte@latest', '@sveltejs/vite-plugin-svelte@latest'],
    files,
    runs,
  },
]
