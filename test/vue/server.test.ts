// @vitest-environment node
import { expect, test } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import type { BotijoOptions } from '../../src/options.ts'
import { Botijo } from '../../src/vue/index.ts'

const draw = (lookAt?: BotijoOptions['lookAt']): Promise<string> => {
  return renderToString(
    createSSRApp({ render: () => h(Botijo, { name: 'ada', lookAt }) }),
  )
}

test('Should render the whole bot without a browser', async () => {
  const app = createSSRApp({ render: () => h(Botijo, { name: 'ada' }) })
  const html = await renderToString(app)

  expect(typeof document).toBe('undefined')
  expect(html).toContain('data-b="skin"')
  expect(html).toContain('viewBox="0 0 100 100"')
})

test('Should not say on the server where it looks', async () => {
  const ahead = await draw()

  expect(await draw({ x: 900, y: 0 })).toBe(ahead)
  expect(await draw(() => document.body)).toBe(ahead)
})

test('Should accept a badge and its corner and colour in kebab case', async () => {
  const app = createSSRApp({
    render: () =>
      h(Botijo, {
        badge: 'dot',
        'badge-corner': 'bottom-left',
        'badge-color': '#456',
      }),
  })
  const html = await renderToString(app)

  expect(html).toContain('data-b="badge"')
  expect(html).toContain('stop-color="#456"')
  expect(html.split('>')[0]).not.toMatch(/badge/i)
})
