import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'
import { solid } from './scripts/build/solid.ts'

export default defineConfig({
  plugins: [solid()],
  resolve: { tsconfigPaths: true },
  environments: { client: { resolve: { conditions: ['browser'] } } },
  test: {
    environment: 'jsdom',
    setupFiles: ['test/setup.ts'],
    server: {
      deps: {
        inline: [
          /\/solid-js\//,
          /\/@solidjs\//,
          'preact-10',
          'preact-render-to-string',
          '@preact/signals',
        ],
      },
    },
    restoreMocks: true,
    unstubGlobals: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'library',
          include: ['test/**/*.test.{ts,tsx}'],
          exclude: ['test/svelte/**'],
        },
      },
      {
        extends: true,
        plugins: [svelte({ configFile: false })],
        resolve: { conditions: ['browser'] },
        test: { name: 'svelte', include: ['test/svelte/**/*.test.ts'] },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      reporter: ['text', 'html'],
      thresholds: {
        statements: 99,
        branches: 99,
        functions: 100,
        lines: 100,
      },
    },
  },
})
