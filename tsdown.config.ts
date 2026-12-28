import { defineConfig } from 'tsdown'
import { solid, solidBanner, solidVariants } from './scripts/build/solid.ts'
import { svelteSource } from './scripts/build/svelte.ts'

const ENTRIES = {
  index: 'src/index.ts',
  react: 'src/react/index.ts',
  vue: 'src/vue/index.ts',
  solid: 'src/solid/index.ts',
  preact: 'src/preact/index.ts',
  audio: 'src/audio/index.ts',
  server: 'src/server/index.ts',
}

const SVELTE_ENTRIES = {
  'svelte/index': 'src/svelte/index.ts',
  'svelte/engine': 'src/svelte/engine.ts',
}

export default defineConfig({
  entry: ENTRIES,
  format: {
    esm: { entry: { ...ENTRIES, ...SVELTE_ENTRIES } },
    cjs: {},
  },
  minify: { compress: true, mangle: false, codegen: false },
  platform: 'neutral',
  target: 'es2022',
  tsconfig: 'tsconfig.build.json',
  dts: { oxc: true, entry: 'src/**/index.ts' },
  outputOptions: { postBanner: solidBanner },
  plugins: [solid(), solidVariants(), svelteSource()],
  deps: {
    neverBundle: [
      'react',
      'react/jsx-runtime',
      'vue',
      /^svelte(\/|$)/,
      /\.svelte$/,
      /^solid-js(\/|$)/,
      '@solidjs/web',
      /^preact(\/|$)/,
    ],
  },
  publint: { strict: true },
  attw: {
    profile: 'node16',
    level: 'error',
    excludeEntrypoints: ['./svelte'],
  },
  checks: { moduleLevelDirective: false },
})
