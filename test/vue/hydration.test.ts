import { expect, test, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { Botijo } from '../../src/vue/index.ts'

const bots = {
  render: () => [
    h(Botijo, { name: 'ada', state: 'thinking', label: 'Ada' }),
    h(Botijo, { finish: 'glass', color: ['mint', 'sky'], size: '2em' }),
    h(Botijo, { lookAt: { x: 900, y: 0 }, animate: false }),
  ],
}

test('Should hydrate without complaints', async () => {
  const complain = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const fail = vi.spyOn(console, 'error').mockImplementation(() => {})
  const host = document.createElement('div')

  host.innerHTML = await renderToString(createSSRApp(bots))

  const app = createSSRApp(bots)

  app.mount(host)

  expect(host.querySelectorAll('svg')).toHaveLength(3)
  expect(complain).not.toHaveBeenCalled()
  expect(fail).not.toHaveBeenCalled()

  app.unmount()
})
