import { resolve } from 'node:path'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { flushSync, hydrate, unmount } from 'svelte'
import { runnerImport } from 'vite'
import { expect, test, vi } from 'vitest'
import Bots from './bots.svelte'
import type * as Server from './render-bots.ts'

const renderOnServer = async (): Promise<string> => {
  const { module } = await runnerImport<typeof Server>(
    resolve(import.meta.dirname, 'render-bots.ts'),
    { plugins: [svelte({ configFile: false })] },
  )

  return module.body
}

test('Should hydrate without complaints', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const fail = vi.spyOn(console, 'error').mockImplementation(() => {})
  const host = document.createElement('div')

  host.innerHTML = await renderOnServer()

  const before = [...host.querySelectorAll('svg')]
  const bots = hydrate(Bots, { target: host })

  flushSync()

  const after = [...host.querySelectorAll('svg')]

  expect(before).toHaveLength(2)
  expect(after).toHaveLength(2)
  expect(after.every((svg, index) => svg === before[index])).toBe(true)
  expect(warn).not.toHaveBeenCalled()
  expect(fail).not.toHaveBeenCalled()

  await unmount(bots)
})
