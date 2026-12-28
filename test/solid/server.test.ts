// @vitest-environment node
import { createComponent, renderToStream, renderToString } from '@solidjs/web'
import { createMemo } from 'solid-js'
import { expect, test } from 'vitest'
import { Botijo } from '../../src/solid/index.ts'

const Late = () => {
  const state = createMemo(async () => Promise.resolve('success' as const))

  return createComponent(Botijo, {
    name: 'ada',
    get state() {
      return state()
    },
  })
}

test('Should render the whole bot without a browser', () => {
  const html = renderToString(() => createComponent(Botijo, { name: 'ada' }))

  expect(typeof document).toBe('undefined')
  expect(html).toContain('data-b="skin"')
  expect(html).toContain('viewBox="0 0 100 100"')
})

test('Should wait for an option that is on its way', async () => {
  const html = await renderToStream(() => createComponent(Late, {}))

  expect(html).toContain('data-b="skin"')
})
