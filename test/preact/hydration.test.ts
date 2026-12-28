import { h, hydrate, render } from 'preact'
import { renderToString } from 'preact-render-to-string'
import { expect, test, vi } from 'vitest'
import { Botijo } from '../../src/preact/index.ts'

test('Should hydrate the svg of the server without complaints', async () => {
  await import('preact/debug')

  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const complain = vi.spyOn(console, 'error').mockImplementation(() => {})
  const host = document.createElement('div')
  const bots = h('p', null, [
    h(Botijo, { key: 'ada', name: 'ada', state: 'thinking', label: 'Ada' }),
    h(Botijo, { key: 'glass', finish: 'glass', color: ['mint', 'sky'] }),
  ])

  host.innerHTML = renderToString(bots)

  const [ada, glass] = host.querySelectorAll('svg')

  hydrate(bots, host)

  const [first, second, ...others] = host.querySelectorAll('svg')

  expect(first).toBe(ada)
  expect(second).toBe(glass)
  expect(others).toHaveLength(0)
  expect(warn).not.toHaveBeenCalled()
  expect(complain).not.toHaveBeenCalled()

  render(null, host)
})
